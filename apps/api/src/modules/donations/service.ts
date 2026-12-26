import { toMinor, usdCentsOf } from "@cmp/shared/donations/config";
import { safeReturnPath } from "@cmp/shared/donations/return-path";
import { checkMomoPhone, getMomoCountry } from "@cmp/shared/donations/countries";
import type { DonationInput } from "@cmp/shared/donations/validation";
import { dataSource } from "../../data-source";
import { Donation, DonationEvent } from "../../entities";
import { config } from "../../config";
import { ensureSponsorshipForDonation } from "../sponsorship/sponsor-profile.service";
import { findOrCreateDonor } from "./donors";
import { isSponsorshipPayment, queueSubmission } from "./payment-emails";
import { alertStaffOfSubmission } from "./payment-notifications";
import { chargeInLocalCurrency } from "./momo-markets";
import { changeDonationStatus } from "./lifecycle";
import { providerByName, type PaymentProvider } from "./providers";
import type { NextStep } from "./providers/types";
import { newReference, signReference } from "./tokens";

const donations = () => dataSource.getRepository(Donation);

type Extras = { locale: string; studentId?: string | null };

/** Records the donation as "pending" with a server-generated reference (retries on the rare collision). */
export async function createDonation(input: DonationInput, extras: Extras, provider: PaymentProvider): Promise<Donation> {
  const mobileMoney = input.method !== "card";
  const check = input.phone && mobileMoney ? checkMomoPhone(input.country, input.phone) : null;
  const payerPhone = check?.ok ? check.msisdn : null;
  const created = await dataSource.transaction(async (manager) => {
    const donor = await findOrCreateDonor(manager, {
      type: input.donorType,
      name: input.name,
      organization: input.donorType === "organization" ? input.organization : null,
      email: input.email,
      phone: payerPhone ?? input.phone,
      country: mobileMoney ? input.country : null,
      locale: extras.locale,
    });
    const amountMinor = toMinor(input.amount, input.currency);
    let sponsorshipId: string | null = null;
    if (extras.studentId) {
      if (!donor.isSponsor) {
        donor.isSponsor = true;
        await manager.save(donor);
      }
      const sponsorship = await ensureSponsorshipForDonation(manager, donor, extras.studentId, {
        amountMinor,
        currency: input.currency,
        frequency: input.frequency,
      });
      sponsorshipId = sponsorship.id;
    }
    const donation = manager.create(Donation, {
      reference: await uniqueReference(),
      donorId: donor.id,
      amountMinor,
      currency: input.currency,
      purpose: input.purpose,
      campaignSlug: input.purpose === "campaign" ? input.campaign : null,
      studentId: extras.studentId ?? null,
      sponsorshipId,
      frequency: input.frequency,
      anonymous: input.anonymous,
      method: input.method,
      provider: provider.name,
      payerPhone,
      payerCountry: mobileMoney ? input.country : null,
      message: input.message,
      locale: extras.locale,
      isTest: provider.isTest,
    });
    await manager.save(donation);
    donation.donor = donor;
    await manager.insert(DonationEvent, { donationId: donation.id, status: "pending", source: "donor", note: "Donation form submitted" });
    if (isSponsorshipPayment(donation)) await queueSubmission(manager, donation, donor);
    return donation;
  });
  // Never fail a payment because an alert could not be written.
  if (isSponsorshipPayment(created)) await alertStaffOfSubmission(created.id).catch((error) => console.error("Submission alert failed", error));
  return created;
}

async function uniqueReference(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = newReference("CMP");
    if (!(await donations().existsBy({ reference }))) return reference;
  }
  throw new Error("Could not generate a unique donation reference");
}

/** Cards are always charged in US dollars: a gift given in RWF is converted at the published rate. */
function cardCharge(donation: Donation): { amountMinor: number; currency: string } {
  return { amountMinor: usdCentsOf(donation.amountMinor, donation.currency), currency: "USD" };
}

/** Asks the provider to start the payment. A provider error marks the donation failed. */
export async function startPayment(donation: Donation, provider: PaymentProvider, returnTo?: string | null): Promise<NextStep | null> {
  // Every gift is recorded in USD. Mobile money providers charge whole units of the payer's local currency (RWF in Rwanda).
  const market = getMomoCountry(donation.payerCountry ?? "RW");
  const charge = donation.method === "card" ? cardCharge(donation) : donation.currency === "RWF" && market?.code === "RW" ? { amountMinor: donation.amountMinor, currency: donation.currency } : market ? chargeInLocalCurrency(market, usdCentsOf(donation.amountMinor, donation.currency)) : null;
  if (!charge) {
    await changeDonationStatus(donation.id, { status: "failed", source: "provider", note: "Mobile money isn't switched on for the payer's country." });
    return null;
  }
  try {
    const result = await provider.initiate({
      reference: donation.reference,
      amountMinor: charge.amountMinor,
      currency: charge.currency,
      phone: donation.payerPhone ?? undefined,
      country: donation.payerCountry ?? undefined,
      description: "Donation to Comfort My People International",
      frequency: donation.frequency,
      email: donation.donor?.email ?? undefined,
      returnUrl: thankYouUrl(donation, returnTo),
    });
    await donations().update(donation.id, { providerReference: result.providerReference });
    return result.next;
  } catch (error) {
    console.error(`Payment start failed for ${donation.reference}`, error);
    await changeDonationStatus(donation.id, { status: "failed", source: "provider", note: "The payment provider could not start the payment." });
    return null;
  }
}

/** The donor's signed thank-you page, where hosted payment pages send them back. */
export function thankYouUrl(donation: Donation, returnTo?: string | null): string {
  const base = config.siteUrl.replace(/\/$/, "");
  const back = safeReturnPath(returnTo);
  return `${base}/${donation.locale}/donate/thank-you/${donation.reference}?t=${signReference(donation.reference)}${back ? `&r=${encodeURIComponent(back)}` : ""}`;
}


export function findByReference(reference: string): Promise<Donation | null> {
  return donations().findOne({ where: { reference }, relations: { donor: true } });
}

/** Pending gifts are always re-checked; a provider callback may also turn a failed (e.g. expired) gift into a paid one. */
function isRecheckable(donation: Donation, source: "provider" | "callback"): boolean {
  return donation.status === "pending" || (source === "callback" && donation.status === "failed");
}

/** Re-checks a donation with its provider (never trusting callback bodies) and records the outcome. */
export async function refreshDonation(donation: Donation, source: "provider" | "callback" = "provider", eventType?: string): Promise<Donation> {
  if (!isRecheckable(donation, source) || !donation.providerReference) return donation;
  const provider = providerByName(donation.provider);
  if (!provider) return donation;

  const status = await provider.checkStatus(donation.providerReference, eventType, donation.payerCountry).catch(() => "pending" as const);
  if (status === "pending" || status === donation.status) return donation;
  const note = status === "succeeded" ? "Confirmed by the payment provider" : "Declined or cancelled at the payment provider";
  await changeDonationStatus(donation.id, { status, source, note });
  return (await findByReference(donation.reference)) ?? donation;
}

/** What the donor's own status/receipt page may show (they hold the signed link). */
export function donorView(donation: Donation) {
  return {
    reference: donation.reference,
    status: donation.status,
    amountMinor: donation.amountMinor,
    currency: donation.currency,
    method: donation.method,
    frequency: donation.frequency,
    purpose: donation.purpose,
    isTest: donation.isTest,
    payerPhone: donation.payerPhone ? `${donation.payerPhone.slice(0, 5)}•••${donation.payerPhone.slice(-3)}` : null,
    receiptNumber: donation.receiptNumber,
    confirmedAt: donation.confirmedAt,
    createdAt: donation.createdAt,
    donorName: donation.donor?.organization ?? donation.donor?.name ?? null,
  };
}
