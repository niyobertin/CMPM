"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";

export async function setSubscriberActiveAction(id: string, active: boolean): Promise<void> {
  await adminApi(`/subscribers/${id}`, { method: "PATCH", body: { active } });
  revalidatePath("/admin/subscribers");
}

export async function deleteSubscriberAction(id: string): Promise<void> {
  await adminApi(`/subscribers/${id}`, { method: "DELETE" });
  revalidatePath("/admin/subscribers");
}
