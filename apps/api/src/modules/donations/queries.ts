import { donationStatuses, paymentMethods, type DonationStatus, type PaymentMethod } from "@cmp/shared/enums";
import { dataSource } from "../../data-source";
import { Donation } from "../../entities";

export type DonationFilters = { status?: DonationStatus; method?: PaymentMethod; from?: string; to?: string; q?: string; includeTests: boolean };

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Reads list filters from a query string, ignoring anything invalid. */
export function donationFilters(query: Record<string, unknown>): DonationFilters {
  return {
    status: donationStatuses.find((s) => s === query.status),
    method: paymentMethods.find((m) => m === query.method),
    from: isDate(query.from) ? query.from : undefined,
    to: isDate(query.to) ? query.to : undefined,
    q: typeof query.q === "string" && query.q.trim() ? query.q.trim().slice(0, 80) : undefined,
    includeTests: query.tests === "1",
  };
}

/** Newest first. Dates are whole days in Kigali time. */
export function listDonations(filters: DonationFilters, limit = 300): Promise<Donation[]> {
  const query = dataSource.getRepository(Donation).createQueryBuilder("d").leftJoinAndSelect("d.donor", "donor").orderBy("d.created_at", "DESC").take(limit);
  if (filters.status) query.andWhere("d.status = :status", { status: filters.status });
  if (filters.method) query.andWhere("d.method = :method", { method: filters.method });
  if (filters.from) query.andWhere("d.created_at >= (:from::date AT TIME ZONE 'Africa/Kigali')", { from: filters.from });
  if (filters.to) query.andWhere("d.created_at < ((:to::date + 1) AT TIME ZONE 'Africa/Kigali')", { to: filters.to });
  if (filters.q) query.andWhere("(d.reference ILIKE :q OR donor.name ILIKE :q OR donor.email ILIKE :q OR donor.organization ILIKE :q)", { q: `%${filters.q}%` });
  if (!filters.includeTests) query.andWhere("d.is_test = false");
  return query.getMany();
}
