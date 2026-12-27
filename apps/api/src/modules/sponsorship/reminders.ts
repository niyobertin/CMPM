import { dataSource } from "../../data-source";
import { config } from "../../config";
import { Donor, Sponsorship } from "../../entities";
import { badRequest } from "../../lib/http";
import { channelEnabled } from "../notifications/preferences";
import { notifySponsor } from "../notifications/sponsor";
import { renderEmail } from "../notifications/templates";
import { readSettings } from "../settings/settings.routes";
import { allSponsorships, sponsorshipById, type SponsorshipRow } from "./admin-sponsors.service";

const HOUR = 3_600_000;

const isLate = (row: SponsorshipRow) => row.paymentStatus === "overdue" || row.paymentStatus === "past_due";

function money(minor: number, currency: string): string {
  return currency === "RWF" ? `RWF ${minor.toLocaleString("en")}` : `US$${(minor / 100).toFixed(2)}`;
}

/** Marks the sponsorship as reminded; false when that already happened in the last day. */
async function claim(id: string): Promise<boolean> {
  const result = await dataSource.getRepository(Sponsorship).createQueryBuilder().update().set({ lastReminderAt: () => "now()" })
    .where("id = :id AND (last_reminder_at IS NULL OR last_reminder_at < now() - interval '1 day')", { id }).execute();
  return result.affected === 1;
}

/** Emails one late sponsor; says why when nothing can be sent. */
async function remind(row: SponsorshipRow): Promise<void> {
  if (!isLate(row)) throw badRequest("This sponsorship has no late payment.");
  const email = row.sponsor.email?.toLowerCase();
  if (!email) throw badRequest("This sponsor has no email address.");
  if (!(await channelEnabled("sponsor", email, "sponsorship", "email"))) throw badRequest("This sponsor has turned off sponsorship emails.");
  if (!(await claim(row.id))) throw badRequest("A reminder was already sent in the last 24 hours.");
  await send(row, email);
}

async function send(row: SponsorshipRow, email: string): Promise<void> {
  const donor = await dataSource.getRepository(Donor).findOneByOrFail({ id: row.sponsor.id });
  const locale = ["en", "fr", "sw", "rw"].includes(donor.locale) ? donor.locale : "en";
  // Guests have no account to open, so their button leads to the giving page.
  const path = row.sponsor.accountType === "registered" ? "/sponsor/my?tab=payments" : "/donate";
  const due = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Kigali" }).format(new Date(row.nextPaymentAt!));
  const mail = await renderEmail("sponsor.payment-reminder", locale, { name: donor.name, amount: money(row.amountMinor, row.currency), reference: row.reference, date: due, link: `${config.siteUrl}/${locale}${path}` });
  await notifySponsor({ event: "sponsor.payment-reminder", email, title: mail.subject, body: row.reference, link: "/sponsor/my?tab=payments", dedupeKey: `payment-reminder:${row.id}:${new Date().toISOString().slice(0, 10)}`, mail });
}

export async function remindSponsorship(id: string): Promise<SponsorshipRow> {
  const row = await sponsorshipById(id);
  await remind(row);
  return row;
}

/** Reminds every past-due sponsor who can be emailed; those who can't are counted as skipped. */
async function remindAll(rows: SponsorshipRow[]): Promise<{ sent: number; skipped: number }> {
  let sent = 0;
  for (const row of rows) {
    await remind(row).then(() => { sent += 1; }, (error) => console.error(`Reminder not sent for ${row.reference}:`, error.message));
  }
  return { sent, skipped: rows.length - sent };
}

export async function remindPastDue(): Promise<{ sent: number; skipped: number }> {
  return remindAll(await allSponsorships({ paymentStatus: "past_due" }));
}

/** Automatic reminders, when switched on: one for each missed payment. */
export async function sendAutomaticReminders(): Promise<number> {
  if (!(await readSettings()).sponsorship.autoReminders) return 0;
  const pastDue = await allSponsorships({ paymentStatus: "past_due" });
  const waiting = pastDue.filter((row) => !row.lastReminderAt || new Date(row.lastReminderAt) < new Date(row.nextPaymentAt!));
  return (await remindAll(waiting)).sent;
}

export function startPaymentReminders(): void {
  setInterval(() => void sendAutomaticReminders().catch((error) => console.error("Payment reminders failed", error)), HOUR).unref();
}
