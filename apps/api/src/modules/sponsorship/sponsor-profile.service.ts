import { randomBytes } from "node:crypto";
import type { Frequency } from "@cmp/shared/enums";
import type { EntityManager } from "typeorm";
import { dataSource } from "../../data-source";
import { Donation, Donor, SponsorAccount, Sponsorship } from "../../entities";

const donors = () => dataSource.getRepository(Donor);
const accounts = () => dataSource.getRepository(SponsorAccount);

export type SponsorshipDraft = {
  amountMinor: number;
  currency: string;
  frequency: Frequency;
};

/** A short, unique, human-readable agreement reference. */
export function newSponsorshipReference(): string {
  return `SP-${randomBytes(4).toString("hex").toUpperCase()}`;
}

async function uniqueSponsorshipReference(manager?: EntityManager): Promise<string> {
  const repository = manager ? manager.getRepository(Sponsorship) : dataSource.getRepository(Sponsorship);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const reference = newSponsorshipReference();
    if (!(await repository.existsBy({ reference }))) return reference;
  }
  throw new Error("Could not generate a unique sponsorship reference");
}

function addOneMonth(date: Date): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
}

/**
 * Links an existing guest donor profile to a portal account, or creates the profile when the account
 * has never given. The same donor row keeps all gifts, letters and agreements when a guest signs up.
 */
export async function ensureSponsorDonor(account: SponsorAccount): Promise<Donor> {
  const repository = donors();
  const already = await repository.findOneBy({ sponsorAccountId: account.id });
  if (already) return already;

  const email = account.email.toLowerCase();
  const existing = await repository
    .createQueryBuilder("d")
    .where("lower(d.email) = :email", { email })
    .orderBy("d.created_at", "ASC")
    .getOne();
  if (existing) {
    if (!existing.sponsorAccountId) {
      await repository.update(existing.id, {
        sponsorAccountId: account.id,
        isSponsor: true,
        name: existing.name || account.name,
        locale: existing.locale || account.locale,
      }).catch(async () => {
        // Another request linked it at the same time: use that profile.
      });
    }
    return (await repository.findOneBy({ sponsorAccountId: account.id })) ?? repository.findOneByOrFail({ id: existing.id });
  }

  try {
    return await repository.save(repository.create({
      type: "individual",
      name: account.name,
      organization: null,
      email,
      phone: null,
      country: null,
      locale: account.locale || "en",
      isSponsor: true,
      sponsorAccountId: account.id,
    }));
  } catch {
    const linked = await repository.findOneBy({ sponsorAccountId: account.id });
    if (linked) return linked;
    throw new Error("Could not create the sponsor profile.");
  }
}

/** Links a donor to the verified account with the same email, if there is one. */
export async function linkDonorToAccount(account: SponsorAccount): Promise<void> {
  await ensureSponsorDonor(account);
}

export function sponsorAccountFor(donor: Pick<Donor, "sponsorAccountId">): Promise<SponsorAccount | null> {
  return donor.sponsorAccountId ? accounts().findOneBy({ id: donor.sponsorAccountId }) : Promise.resolve(null);
}

/**
 * Finds the live sponsorship agreement for this donor and child, or creates a pending one inside
 * the donation transaction. The partial unique index makes duplicates impossible even under retries.
 */
export async function ensureSponsorshipForDonation(manager: EntityManager, donor: Donor, studentId: string, draft: SponsorshipDraft): Promise<Sponsorship> {
  const repository = manager.getRepository(Sponsorship);
  const existing = await repository.createQueryBuilder("s")
    .where("s.donor_id = :donorId AND s.student_id = :studentId AND s.status IN ('pending', 'active', 'paused')", { donorId: donor.id, studentId })
    .orderBy("s.created_at", "DESC")
    .getOne();
  if (existing) {
    // A pending agreement follows the first attempt's agreed amount; an active one keeps its own terms.
    if (existing.status === "pending") {
      existing.amountMinor = draft.amountMinor;
      existing.currency = draft.currency;
      existing.frequency = draft.frequency;
      await repository.save(existing);
    }
    return existing;
  }
  const sponsorship = repository.create({
    reference: await uniqueSponsorshipReference(manager),
    donorId: donor.id,
    studentId,
    amountMinor: draft.amountMinor,
    currency: draft.currency,
    frequency: draft.frequency,
    status: "pending",
    startedAt: null,
    nextPaymentAt: null,
    lastPaymentAt: null,
    createdBy: null,
  });
  return repository.save(sponsorship);
}

/**
 * Called inside the donation status transaction when a donation is confirmed. Activates a pending
 * agreement once, sets its schedule, and keeps a cancelled/archived agreement untouched for history.
 */
export async function activateSponsorshipOnDonation(manager: EntityManager, donation: Donation): Promise<void> {
  if (!donation.sponsorshipId) return;
  const repository = manager.getRepository(Sponsorship);
  const sponsorship = await repository.findOne({ where: { id: donation.sponsorshipId }, lock: { mode: "pessimistic_write" } });
  if (!sponsorship) return;
  if (sponsorship.status === "cancelled" || sponsorship.status === "archived") return;
  const paidAt = donation.confirmedAt ?? new Date();
  const firstActivation = sponsorship.status === "pending";
  if (firstActivation) {
    sponsorship.status = "active";
    sponsorship.amountMinor = donation.amountMinor;
    sponsorship.currency = donation.currency;
    sponsorship.frequency = donation.frequency;
    sponsorship.startedAt = sponsorship.startedAt ?? paidAt;
  }
  if (sponsorship.status === "active") {
    sponsorship.lastPaymentAt = paidAt;
    sponsorship.nextPaymentAt = sponsorship.frequency === "monthly" ? addOneMonth(paidAt) : null;
  }
  await repository.save(sponsorship);
}

/** Whether a donor is linked to an active portal account. */
export function accountIsActive(account: SponsorAccount | null): boolean {
  return Boolean(account && account.active && !account.archivedAt);
}
