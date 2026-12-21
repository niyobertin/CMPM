import type { StudentDetail } from "@/lib/api-types";

type Gift = StudentDetail["contributions"][number];

export type Agreement = {
  key: string;
  sponsor: string;
  email: string | null;
  registered: boolean;
  currency: string;
  amountMinor: number;
  frequency: string;
  start: string | null;
  lastPayment: string | null;
  nextPayment: string | null;
  paymentStatus: Gift["status"];
  status: "Active" | "Lapsed" | "Completed" | "Pending";
  donationId: string;
};

const DAY = 86_400_000;
/** A monthly sponsor is Active while their last confirmed gift is under 45 days old (a month plus time to pay). */
const ACTIVE_WINDOW = 45 * DAY;

const addMonth = (iso: string) => { const d = new Date(iso); d.setMonth(d.getMonth() + 1); return d.toISOString(); };

/**
 * One row per sponsor, worked out from the child's real gifts (there is no separate agreement record).
 * Only confirmed gifts count as paid; pending or failed ones never add to what was received.
 */
export function agreementsOf(gifts: Gift[], now = Date.now()): Agreement[] {
  const groups = new Map<string, Gift[]>();
  for (const g of gifts) {
    const key = g.donor?.email?.toLowerCase() || g.donor?.id || g.id;
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }
  return [...groups.entries()].map(([key, list]): Agreement => {
    const byDate = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const paid = byDate.filter((g) => g.status === "succeeded");
    const latest = byDate[0];
    const lastPaid = paid[0];
    const monthly = latest.frequency === "monthly";
    const lastPayment = lastPaid ? (lastPaid.confirmedAt ?? lastPaid.createdAt) : null;
    const active = monthly && lastPayment !== null && now - new Date(lastPayment).getTime() <= ACTIVE_WINDOW;
    return {
      key,
      sponsor: latest.anonymous ? "Anonymous" : (latest.donor?.organization ?? latest.donor?.name ?? "Unknown"),
      email: latest.donor?.email ?? null,
      registered: latest.registeredSponsor,
      currency: latest.currency,
      amountMinor: (lastPaid ?? latest).amountMinor,
      frequency: latest.frequency,
      start: paid.length ? (paid[paid.length - 1].confirmedAt ?? paid[paid.length - 1].createdAt) : null,
      lastPayment,
      nextPayment: active && lastPayment ? addMonth(lastPayment) : null,
      paymentStatus: latest.status,
      status: !lastPaid ? "Pending" : !monthly ? "Completed" : active ? "Active" : "Lapsed",
      donationId: latest.id,
    };
  }).sort((a, b) => Number(b.status === "Active") - Number(a.status === "Active") || (b.lastPayment ?? "").localeCompare(a.lastPayment ?? ""));
}

/** Confirmed totals per currency, never mixed. */
export function receivedByCurrency(gifts: Gift[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const g of gifts) if (g.status === "succeeded") totals.set(g.currency, (totals.get(g.currency) ?? 0) + g.amountMinor);
  return totals;
}

/** Whole months from the first confirmed gift to now, or null before any. */
export function monthsSponsored(agreements: Agreement[], now = Date.now()): number | null {
  const starts = agreements.map((a) => a.start).filter((x): x is string => !!x).sort();
  return starts.length ? Math.max(1, Math.round((now - new Date(starts[0]).getTime()) / (30.44 * DAY))) : null;
}
