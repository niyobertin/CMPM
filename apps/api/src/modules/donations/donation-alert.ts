import { formatUsd } from "@cmp/shared/donations/config";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { Donation } from "../../entities";
import { button, escape, layout } from "../email/templates";
import { notifyStaff } from "../notifications/staff";

/** Finance and admins hear about every confirmed payment (bell + email), so none goes unnoticed. */
export async function alertStaffOfPayment(donationId: string): Promise<void> {
  const donation = await dataSource.getRepository(Donation).findOne({ where: { id: donationId }, relations: { donor: true } });
  if (!donation) return;
  const who = donation.donor?.name || "A donor";
  const amount = formatUsd(donation.amountMinor, donation.currency);
  const monthly = donation.frequency === "monthly" ? " (monthly)" : "";
  const link = `/admin/donations/${donation.id}`;
  await notifyStaff({
    permission: "donations:read",
    kind: "new-payment",
    title: `New payment: ${amount}${monthly} from ${who}`,
    body: `${donation.method} · ${donation.purpose} · ${donation.reference}`.slice(0, 140),
    link,
    email: (user) => paymentEmail({ staffName: user.name, who, amount: amount + monthly, reference: donation.reference, url: `${config.siteUrl}${link}` }),
  });
}

type PaymentEmail = { staffName: string; who: string; amount: string; reference: string; url: string };

function paymentEmail(e: PaymentEmail): { subject: string; html: string; text: string } {
  const html = layout(
    `<p>Hello ${escape(e.staffName)},</p><p><strong>${escape(e.who)}</strong> just gave <strong>${escape(e.amount)}</strong> (${escape(e.reference)}). The payment is confirmed.</p>${button(e.url, "Open the payment")}`,
  );
  const text = `Hello ${e.staffName},\n\n${e.who} just gave ${e.amount} (${e.reference}). The payment is confirmed.\n\nOpen the payment: ${e.url}`;
  return { subject: `New payment: ${e.amount} from ${e.who}`, html, text };
}
