import { In, LessThan } from "typeorm";
import { dataSource } from "../../data-source";
import { Donation } from "../../entities";
import { changeDonationStatus } from "./lifecycle";
import { refreshDonation } from "./service";

/**
 * Mobile-money requests the donor never approved would otherwise stay "pending" forever.
 * After PENDING_EXPIRY_MINUTES (30 by default) we ask the provider one last time, then mark the gift
 * failed. "failed" may still become "succeeded", so a late confirmation from the provider is not lost.
 * Card gifts are left alone: Stripe expires unpaid Checkout sessions itself and its webhook records that.
 */
export const expiryMinutes = () => Number(process.env.PENDING_EXPIRY_MINUTES) || 30;

export async function expireStalePayments(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - expiryMinutes() * 60_000);
  const stale = await dataSource.getRepository(Donation).find({
    where: { status: "pending", method: In(["mtn_momo", "airtel_money"]), createdAt: LessThan(cutoff) },
    relations: { donor: true },
    take: 100,
  });
  let expired = 0;
  for (const donation of stale) {
    const checked = await refreshDonation(donation);
    if (checked.status !== "pending") continue;
    const note = `No confirmation from the payment provider within ${expiryMinutes()} minutes`;
    if (await changeDonationStatus(donation.id, { status: "failed", source: "system", note })) expired += 1;
  }
  return expired;
}

/** Checks every five minutes while the API runs. */
export function startPaymentExpiry(): void {
  const run = () => void expireStalePayments().catch((error) => console.error("Payment expiry failed", error));
  setInterval(run, 5 * 60_000).unref();
}
