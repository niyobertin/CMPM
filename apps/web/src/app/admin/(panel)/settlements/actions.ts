"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** Sends the settlement (and its statement CSV, if any) to the API, which matches every line. */
export async function createSettlementAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const body = new FormData();
  for (const [key, value] of form.entries()) if (!(value instanceof File) || value.size > 0) body.set(key, value);
  return fromApi(async () => {
    const result = await adminApi<{ lines: number }>("/settlements", { method: "POST", body });
    revalidatePath("/admin/settlements");
    return success(`Saved with ${result.lines} statement lines.`);
  });
}
