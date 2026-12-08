"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

export async function setSubscriberActiveAction(id: string, active: boolean): Promise<void> {
  await adminApi(`/subscribers/${id}`, { method: "PATCH", body: { active } });
  revalidatePath("/admin/subscribers");
}

export async function deleteSubscriberAction(id: string): Promise<void> {
  await adminApi(`/subscribers/${id}`, { method: "DELETE" });
  revalidatePath("/admin/subscribers");
}

/** Sends the newsletter to subscribers, or (test=1) only to you. */
export async function sendNewsletterAction(_state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    const result = await adminApi<{ test?: boolean; to?: string; recipients?: number }>("/newsletters", { method: "POST", body: Object.fromEntries(form) });
    revalidatePath("/admin/subscribers");
    return success(result.test ? `Test sent to ${result.to}.` : `Sending to ${result.recipients} subscribers.`);
  });
}
