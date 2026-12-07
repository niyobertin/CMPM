"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/auth/audit";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { deleteMessage, setMessageStatus } from "@/cms/inbox-store";
import type { MessageStatus } from "@/db/schema";

export async function setMessageStatusAction(id: string, status: MessageStatus): Promise<void> {
  await requirePermission("inbox:write");
  if (!isUuid(id)) return;
  await setMessageStatus(id, status);
  revalidatePath("/admin/messages");
}

export async function deleteMessageAction(id: string): Promise<void> {
  const user = await requirePermission("inbox:write");
  if (!isUuid(id)) return;
  await deleteMessage(id);
  await audit({ userId: user.id, action: "delete", entity: "contact_message", entityId: id, summary: "Deleted a contact message" });
  revalidatePath("/admin/messages");
}
