"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** Finance records a confirmation (e.g. from the Stripe dashboard), a failure or a refund. */
export async function changeDonationStatusAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/donations/${id}/status`, { method: "POST", body: Object.fromEntries(form) });
    revalidatePath(`/admin/donations/${id}`);
    return success("Saved. The change is in the donation history and the audit log.");
  });
}

/** Sends the donor their receipt again. */
export async function resendReceiptAction(id: string): Promise<void> {
  await adminApi(`/donations/${id}/resend-receipt`, { method: "POST" });
  revalidatePath(`/admin/donations/${id}`);
}

/** Asks the payment provider for the real status of the payment and records it. */
export async function verifyPaymentAction(id: string): Promise<{ before: string; after: string }> {
  const result = await adminApi<{ before: string; after: string }>(`/donations/${id}/verify`, { method: "POST" });
  revalidatePath(`/admin/donations/${id}`);
  return result;
}

/** Full refund of a card payment through Stripe; the reason is kept in the history and the audit log. */
export async function refundDonationAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/donations/${id}/refund`, { method: "POST", body: { note: String(form.get("note") ?? "") } });
    revalidatePath(`/admin/donations/${id}`);
    return success("Refunded in Stripe. The donation is now marked as reversed.");
  });
}
