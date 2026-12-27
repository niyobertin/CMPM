import { formatDonationCurrency, usdMinor } from "../donations/format";

export const shortDate = (value: string | null | undefined) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" }).format(new Date(value));
};

export const longDate = (value: string | null | undefined) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Kigali" }).format(new Date(value));
};

/** Combined amount in USD (RWF at the shared rate), e.g. "USD 219.29". */
export function formatTotals(totals: { currency: string; amountMinor: number }[], empty = "—"): string {
  if (totals.length === 0) return empty;
  const cents = totals.reduce((sum, item) => sum + usdMinor(item.amountMinor, item.currency), 0);
  return formatDonationCurrency(cents, "USD");
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]!.toUpperCase()).join("") || "?";
}

export const sponsorStatusLabels: Record<string, string> = {
  active: "Active",
  pending: "Pending",
  inactive: "Inactive",
  archived: "Archived",
};

export const accountTypeLabels: Record<string, string> = {
  registered: "Registered",
  guest: "Guest",
};

export const paymentStatusLabels: Record<string, string> = {
  paid: "Paid",
  due: "Due",
  overdue: "Overdue",
  past_due: "Past due",
  pending: "Pending",
  failed: "Failed",
  none: "No payment yet",
};

export const frequencyLabels: Record<string, string> = { monthly: "Monthly", once: "One-time" };
