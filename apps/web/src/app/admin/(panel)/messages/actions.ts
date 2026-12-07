"use server";

import type { MessageStatus } from "@cmp/shared/enums";
import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";

export async function setMessageStatusAction(id: string, status: MessageStatus): Promise<void> {
  await adminApi(`/messages/${id}`, { method: "PATCH", body: { status } });
  revalidatePath("/admin", "layout");
}

export async function deleteMessageAction(id: string): Promise<void> {
  await adminApi(`/messages/${id}`, { method: "DELETE" });
  revalidatePath("/admin", "layout");
}
