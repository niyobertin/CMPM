import type { DonationStatus } from "@cmp/shared/enums";
import type { EntityManager } from "typeorm";
import { dataSource } from "../../data-source";
import { Donation, DonationEvent, Notification } from "../../entities";
import { activateSponsorshipOnDonation } from "../sponsorship/sponsor-profile.service";
import { alertStaffOfPayment } from "./donation-alert";
import { signReference } from "./tokens";

export type StatusChange = {
  status: DonationStatus;
  source: "donor" | "provider" | "callback" | "staff" | "system";
  note?: string;
  userId?: string;
  providerReference?: string;
};

/** Which status may follow which. Anything else is ignored (late or duplicate callbacks). */
const allowed: Record<DonationStatus, DonationStatus[]> = {
  pending: ["succeeded", "failed", "cancelled"],
  succeeded: ["reversed"],
  failed: ["succeeded"],
  cancelled: [],
  reversed: [],
};

export function canMove(from: DonationStatus, to: DonationStatus): boolean {
  return allowed[from].includes(to);
}

/**
 * Moves a donation to a new status exactly once (row lock + transition rules), so polling,
 * retried callbacks and staff clicks can never double-confirm. Returns true when this call changed it.
 */
export async function changeDonationStatus(donationId: string, change: StatusChange): Promise<boolean> {
  const changed = await dataSource.transaction(async (manager) => {
    const donation = await manager.getRepository(Donation).findOne({ where: { id: donationId }, lock: { mode: "pessimistic_write" } });
    if (!donation || !canMove(donation.status, change.status)) return false;

    if (change.status === "succeeded") await confirm(manager, donation);
    donation.status = change.status;
    if (change.providerReference) donation.providerReference = change.providerReference;
    await manager.save(donation);
    await manager.insert(DonationEvent, { donationId, status: change.status, source: change.source, note: change.note ?? null, userId: change.userId ?? null });
    if (change.status === "succeeded") {
      await activateSponsorshipOnDonation(manager, donation);
      await queueConfirmations(manager, donation);
    }
    return true;
  });
  if (changed && change.status === "succeeded") await alertStaffOfPayment(donationId).catch((error) => console.error("Staff payment alert failed", error));
  return changed;
}

async function confirm(manager: EntityManager, donation: Donation): Promise<void> {
  donation.confirmedAt = new Date();
  if (donation.receiptNumber) return;
  const [{ next }] = await manager.query(`SELECT nextval('receipt_number_seq')::int AS next`);
  donation.receiptNumber = next;
}

/** One email (and an SMS when a phone is known) per confirmed donation; the unique key prevents duplicates. */
async function queueConfirmations(manager: EntityManager, donation: Donation): Promise<void> {
  const donor = await manager.getRepository(Donation).findOne({ where: { id: donation.id }, relations: { donor: true } }).then((row) => row?.donor);
  if (!donor) return;
  const payload = { reference: donation.reference, amountMinor: donation.amountMinor, currency: donation.currency, locale: donation.locale, name: donor.name, token: signReference(donation.reference) };
  const messages = [
    donor.email ? { channel: "email" as const, kind: "donation_receipt", dedupeKey: `donation:${donation.id}:receipt:email`, recipient: donor.email, payload } : null,
    donation.payerPhone ? { channel: "sms" as const, kind: "donation_receipt", dedupeKey: `donation:${donation.id}:receipt:sms`, recipient: donation.payerPhone, payload } : null,
  ].filter((message) => message !== null);
  if (messages.length > 0) await manager.createQueryBuilder().insert().into(Notification).values(messages).orIgnore().execute();
}
