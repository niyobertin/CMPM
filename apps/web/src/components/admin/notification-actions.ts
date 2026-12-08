"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/auth/admin-api";

/** Marks one notification read, then opens the page it points to. */
export async function openNotification(id: string, link: string): Promise<void> {
  await adminApi(`/notifications/${id}/read`, { method: "POST" });
  revalidatePath("/admin", "layout");
  redirect(link.startsWith("/admin") ? link : "/admin");
}

export async function markAllNotificationsRead(): Promise<void> {
  await adminApi("/notifications/read-all", { method: "POST" });
  revalidatePath("/admin", "layout");
}
