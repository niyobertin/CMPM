"use server";

import type { MessageStatus } from "@cmp/shared/enums";
import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

export async function setMessageStatusAction(id: string, status: MessageStatus): Promise<void> {
  await adminApi(`/messages/${id}`, { method: "PATCH", body: { status } });
  revalidatePath("/admin", "layout");
}

export async function deleteMessageAction(id: string): Promise<void> {
  await adminApi(`/messages/${id}`, { method: "DELETE" });
  revalidatePath("/admin", "layout");
}

/** Emails an answer to the sender; the API queues it, retries failures and records the history. */
export async function replyToMessageAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/messages/${id}/replies`, { method: "POST", body: { subject: String(form.get("subject") ?? ""), body: String(form.get("body") ?? "") } });
    revalidatePath("/admin", "layout");
    return success("Reply queued. It is emailed to the sender now and retried automatically if delivery fails.");
  });
}
