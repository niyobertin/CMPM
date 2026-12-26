import type { BadgeTone } from "@/components/admin/status-badge";
import type { DonationRow } from "@/lib/api-types";

/** How staff see a payment: Pending (orange), Approved (green), Rejected (red), or why it never completed. */
export function paymentState(d: Pick<DonationRow, "status" | "rejectionReason">): { tone: BadgeTone; label: string } {
  if (d.status === "succeeded") return { tone: "succeeded", label: "Approved" };
  if (d.status === "failed" && d.rejectionReason) return { tone: "failed", label: "Rejected" };
  return { tone: d.status, label: d.status[0].toUpperCase() + d.status.slice(1) };
}
