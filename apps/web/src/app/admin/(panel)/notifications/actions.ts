"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { ApiError } from "@/lib/api";
import { failure, success, type ActionState } from "../../action-state";

const refresh = () => revalidatePath("/admin", "layout");

/** Mark read / unread / archive for the selected notifications (only the signed-in user's own are touched). */
export async function bulkNotificationsAction(ids: string[], action: "read" | "unread" | "archive"): Promise<void> {
  if (ids.length === 0) return;
  await adminApi("/notifications/bulk", { method: "POST", body: { ids, action } });
  refresh();
}

export async function markAllReadAction(): Promise<void> {
  await adminApi("/notifications/read-all", { method: "POST" });
  refresh();
}

export async function setPreferenceAction(category: string, channel: string, enabled: boolean): Promise<void> {
  await adminApi("/notifications/preferences", { method: "PUT", body: { category, channel, enabled } });
  revalidatePath("/admin/notifications");
}

export async function retryMessageAction(id: string): Promise<void> {
  await adminApi(`/delivery/${id}/retry`, { method: "POST" });
  revalidatePath("/admin/notifications");
}

export async function retryAllDeadAction(): Promise<void> {
  await adminApi("/delivery/retry-dead", { method: "POST" });
  revalidatePath("/admin/notifications");
}

export async function saveTemplateAction(key: string, locale: string, _previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await adminApi(`/delivery/templates/${key}/${locale}`, { method: "PUT", body: { subject: String(formData.get("subject") ?? ""), body: String(formData.get("body") ?? "") } });
  } catch (error) {
    if (error instanceof ApiError) return failure(error.message, error.fields);
    throw error;
  }
  revalidatePath("/admin/notifications");
  return success("Template saved.");
}

export async function resetTemplateAction(key: string, locale: string): Promise<void> {
  await adminApi(`/delivery/templates/${key}/${locale}`, { method: "DELETE" });
  revalidatePath("/admin/notifications");
}

export async function testTemplateAction(key: string, locale: string): Promise<void> {
  await adminApi(`/delivery/templates/${key}/${locale}/test`, { method: "POST" });
}

/** A notification to yourself only, to check that live delivery works. */
export async function sendTestNotificationAction(): Promise<void> {
  await adminApi("/notifications/test", { method: "POST" });
}
