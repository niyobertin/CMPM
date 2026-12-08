"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

export async function changeGiftStatusAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/gifts/${id}/status`, { method: "POST", body: Object.fromEntries(form) });
    revalidatePath(`/admin/gifts/${id}`);
    return success("Status saved.");
  });
}

export async function distributeGiftAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/gifts/${id}/distributions`, { method: "POST", body: Object.fromEntries(form) });
    revalidatePath(`/admin/gifts/${id}`);
    return success("Distribution recorded.");
  });
}
