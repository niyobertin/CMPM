"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** Finance records a confirmation (e.g. from the PayPal statement), a failure or a refund. */
export async function changeDonationStatusAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/donations/${id}/status`, { method: "POST", body: Object.fromEntries(form) });
    revalidatePath(`/admin/donations/${id}`);
    return success("Saved. The change is in the donation history and the audit log.");
  });
}
