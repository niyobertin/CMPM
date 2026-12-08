"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";

/** Staff handed the letter to the child: the sponsor is emailed and sees "Delivered" in their portal. */
export async function markLetterDeliveredAction(id: string): Promise<void> {
  await adminApi(`/letters/${id}`, { method: "PATCH", body: { status: "delivered" } });
  revalidatePath("/admin", "layout");
}
