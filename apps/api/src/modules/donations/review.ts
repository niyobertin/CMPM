import { z } from "zod";
import { audit } from "../../auth/audit";
import { dataSource } from "../../data-source";
import { Donation, Student } from "../../entities";
import { HttpError } from "../../lib/http";
import { changeDonationStatus } from "./lifecycle";

export const reviewSchema = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("approve") }),
  z.object({ decision: z.literal("reject"), reason: z.string().trim().min(3, "Give a reason the sponsor will understand.").max(500) }),
]);

type Review = z.infer<typeof reviewSchema>;

const alreadyDecided = (donation: Donation, review: Review) =>
  review.decision === "approve" ? donation.status === "succeeded" : donation.status === "failed" && donation.rejectionReason !== null;

/**
 * Approves or rejects a pending payment exactly once: the status change holds a row lock, so two clicks
 * (or two staff) can't both apply. Repeating a decision is harmless; contradicting one is refused.
 */
export async function reviewDonation(donation: Donation, review: Review, userId: string) {
  const changed = await changeDonationStatus(donation.id, { status: review.decision === "approve" ? "succeeded" : "failed", source: "staff", userId, note: review.decision === "reject" ? review.reason : "Approved by staff", review });
  const latest = await dataSource.getRepository(Donation).findOneByOrFail({ id: donation.id });
  if (!changed && !alreadyDecided(latest, review)) throw new HttpError(409, "This payment is no longer pending. Refresh to see its current status.");
  if (changed) await audit({ userId, action: review.decision === "approve" ? "confirm" : "update", entity: "donation", entityId: donation.id, summary: `${review.decision === "approve" ? "Approved" : "Rejected"} ${donation.reference}${review.decision === "reject" ? `: ${review.reason}` : ""}` });
  const student = latest.studentId ? await dataSource.getRepository(Student).findOneBy({ id: latest.studentId }) : null;
  return { changed, status: latest.status, studentCode: student?.code ?? null };
}
