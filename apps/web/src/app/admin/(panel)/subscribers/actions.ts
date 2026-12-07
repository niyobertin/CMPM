"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/auth/audit";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { deleteSubscriber, setSubscriberActive } from "@/cms/inbox-store";

export async function setSubscriberActiveAction(id: string, active: boolean): Promise<void> {
  await requirePermission("inbox:write");
  if (!isUuid(id)) return;
  await setSubscriberActive(id, active);
  revalidatePath("/admin/subscribers");
}

export async function deleteSubscriberAction(id: string): Promise<void> {
  const user = await requirePermission("inbox:write");
  if (!isUuid(id)) return;
  await deleteSubscriber(id);
  await audit({ userId: user.id, action: "delete", entity: "subscriber", entityId: id, summary: "Deleted a newsletter subscriber" });
  revalidatePath("/admin/subscribers");
}
