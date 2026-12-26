import { formatUsd } from "@cmp/shared/donations/config";
import type { EntityManager } from "typeorm";
import { config } from "../../config";
import { Donation, Donor, Notification, Student } from "../../entities";
import { button, escape, layout } from "../email/templates";

/** The emails a sponsor gets about one sponsorship payment: submitted, approved, rejected. */
export type PaymentEmailKind = "submitted" | "approved" | "rejected";

type Copy = {
  hello: string;
  labels: { sponsor: string; child: string; reference: string; amount: string; status: string; reason: string };
  cta: string;
} & Record<PaymentEmailKind, { subject: string; text: string; status: string }>;

const copy: Record<string, Copy> = {
  en: {
    hello: "Dear", cta: "Open my sponsor page",
    labels: { sponsor: "Sponsor", child: "Child", reference: "Reference", amount: "Amount", status: "Status", reason: "Reason" },
    submitted: { subject: "We received your sponsorship payment request", status: "Pending", text: "Your sponsorship payment is waiting for confirmation. We will email you as soon as it is approved or rejected." },
    approved: { subject: "Your sponsorship payment was approved", status: "Approved", text: "Thank you. Your payment has been approved and your sponsorship is up to date." },
    rejected: { subject: "Your sponsorship payment was not approved", status: "Rejected", text: "We could not approve this payment. Please check the reason below, then make the payment again from the child's page or reply to the ministry for help." },
  },
  fr: {
    hello: "Cher/Chère", cta: "Ouvrir mon espace parrain",
    labels: { sponsor: "Parrain", child: "Enfant", reference: "Référence", amount: "Montant", status: "Statut", reason: "Motif" },
    submitted: { subject: "Nous avons reçu votre paiement de parrainage", status: "En attente", text: "Votre paiement de parrainage attend d'être confirmé. Nous vous écrirons dès qu'il sera approuvé ou refusé." },
    approved: { subject: "Votre paiement de parrainage est approuvé", status: "Approuvé", text: "Merci. Votre paiement a été approuvé et votre parrainage est à jour." },
    rejected: { subject: "Votre paiement de parrainage n'a pas été approuvé", status: "Refusé", text: "Nous n'avons pas pu approuver ce paiement. Vérifiez le motif ci-dessous, puis refaites le paiement depuis la page de l'enfant ou contactez le ministère." },
  },
  sw: {
    hello: "Mpendwa", cta: "Fungua ukurasa wangu",
    labels: { sponsor: "Mfadhili", child: "Mtoto", reference: "Kumbukumbu", amount: "Kiasi", status: "Hali", reason: "Sababu" },
    submitted: { subject: "Tumepokea ombi la malipo yako ya udhamini", status: "Inasubiri", text: "Malipo yako ya udhamini yanasubiri kuthibitishwa. Tutakutumia barua pepe yakiidhinishwa au kukataliwa." },
    approved: { subject: "Malipo yako ya udhamini yameidhinishwa", status: "Yameidhinishwa", text: "Asante. Malipo yako yameidhinishwa na udhamini wako uko sawa." },
    rejected: { subject: "Malipo yako ya udhamini hayakuidhinishwa", status: "Yamekataliwa", text: "Hatukuweza kuidhinisha malipo haya. Angalia sababu hapa chini, kisha lipa tena kwenye ukurasa wa mtoto au wasiliana na huduma." },
  },
  rw: {
    hello: "Nshuti", cta: "Fungura paji yanjye",
    labels: { sponsor: "Umuterankunga", child: "Umwana", reference: "Ref", amount: "Amafaranga", status: "Uko bihagaze", reason: "Impamvu" },
    submitted: { subject: "Twakiriye ubwishyu bwanyu bw'inkunga", status: "Burategereje", text: "Ubwishyu bwanyu buracyategereje kwemezwa. Tuzaboherereza imeri nibumara kwemezwa cyangwa kwangwa." },
    approved: { subject: "Ubwishyu bwanyu bw'inkunga bwemejwe", status: "Bwemejwe", text: "Murakoze. Ubwishyu bwanyu bwemejwe kandi inkunga yanyu iri ku gihe." },
    rejected: { subject: "Ubwishyu bwanyu bw'inkunga ntibwemejwe", status: "Bwanzwe", text: "Ntitwashoboye kwemeza ubu bwishyu. Reba impamvu hepfo, hanyuma mwongere mwishyure ku paji y'umwana cyangwa mutwandikire." },
  },
};

export const isSponsorshipPayment = (donation: Pick<Donation, "studentId" | "sponsorshipId">) => Boolean(donation.studentId || donation.sponsorshipId);

/** First name only: an inbox is not a safe place for a child's full identity. */
async function childName(manager: EntityManager, donation: Donation): Promise<string> {
  const student = donation.studentId ? await manager.getRepository(Student).findOneBy({ id: donation.studentId }) : null;
  return student?.fullName.trim().split(/\s+/)[0] ?? "";
}

export async function paymentEmailFor(manager: EntityManager, kind: PaymentEmailKind, donation: Donation, donor: Donor) {
  const locale = donation.locale in copy ? donation.locale : "en";
  const t = copy[locale];
  const rows: [string, string][] = [
    [t.labels.sponsor, donor.name],
    [t.labels.child, await childName(manager, donation)],
    [t.labels.reference, donation.reference],
    [t.labels.amount, formatUsd(donation.amountMinor, donation.currency)],
    [t.labels.status, t[kind].status],
    [t.labels.reason, kind === "rejected" ? (donation.rejectionReason ?? "") : ""],
  ];
  const shown = rows.filter(([, value]) => value);
  const url = `${config.siteUrl}/${locale}/sponsor/my?tab=payments`;
  const table = shown.map(([label, value]) => `<tr><td style="padding:4px 12px 4px 0;color:#5b6b7f">${escape(label)}</td><td style="padding:4px 0">${escape(value)}</td></tr>`).join("");
  return {
    subject: t[kind].subject,
    html: layout(`<p>${t.hello} ${escape(donor.name)},</p><p>${escape(t[kind].text)}</p><table role="presentation" cellpadding="0" cellspacing="0">${table}</table>${button(url, t.cta)}`),
    text: `${t.hello} ${donor.name},\n\n${t[kind].text}\n\n${shown.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\n${t.cta}: ${url}`,
  };
}

/** Queued inside the caller's transaction; the dedupe key allows one email per payment and outcome. */
async function queue(manager: EntityManager, kind: PaymentEmailKind, donation: Donation, donor: Donor): Promise<void> {
  if (!donor.email) return;
  const payload = await paymentEmailFor(manager, kind, donation, donor);
  await manager.createQueryBuilder().insert().into(Notification)
    .values({ channel: "email", kind: `payment_${kind}`, dedupeKey: `donation:${donation.id}:${kind}:email`, recipient: donor.email, payload })
    .orIgnore().execute();
}

export const queueSubmission = (manager: EntityManager, donation: Donation, donor: Donor) => queue(manager, "submitted", donation, donor);

export async function queueRejection(manager: EntityManager, donation: Donation): Promise<void> {
  if (!isSponsorshipPayment(donation)) return;
  const donor = await manager.getRepository(Donor).findOneBy({ id: donation.donorId });
  if (donor) await queue(manager, "rejected", donation, donor);
}
