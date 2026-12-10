import "server-only";
import type { DonationStatus, Frequency, PaymentMethod } from "@cmp/shared/enums";
import { api, ApiError } from "@/lib/api";

/** What a donor may see about their own donation (the API checks the signed link). */
export type DonorDonation = {
  reference: string;
  status: DonationStatus;
  amountMinor: number;
  currency: string;
  method: PaymentMethod;
  frequency: Frequency;
  purpose: string;
  isTest: boolean;
  payerPhone: string | null;
  receiptNumber: number | null;
  confirmedAt: string | null;
  createdAt: string;
  donorName: string | null;
  /** Stripe Checkout page to finish a card gift, while it is still open. */
  checkoutUrl: string | null;
};

export async function getDonorDonation(reference: string, token: string | undefined): Promise<DonorDonation | null> {
  if (!token) return null;
  try {
    return await api<DonorDonation>(`/donations/${encodeURIComponent(reference)}?t=${encodeURIComponent(token)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
