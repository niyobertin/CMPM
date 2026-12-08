"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** The form as multipart, leaving out an empty file input. */
function toBody(form: FormData): FormData {
  const body = new FormData();
  for (const [key, value] of form.entries()) if (!(value instanceof File) || value.size > 0) body.set(key, value);
  return body;
}

/** Sends the settlement (and its statement CSV, if any) to the API, which matches every line. */
export async function createSettlementAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const body = toBody(form);
  return fromApi(async () => {
    const result = await adminApi<{ lines: number }>("/settlements", { method: "POST", body });
    revalidatePath("/admin/settlements");
    return success(`Saved with ${result.lines} statement lines.`);
  });
}

/** Corrects a settlement; a new statement file replaces its lines. */
export async function updateSettlementAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const body = toBody(form);
  return fromApi(async () => {
    const result = await adminApi<{ lines: number | null }>(`/settlements/${id}`, { method: "PUT", body });
    revalidatePath("/admin/settlements");
    revalidatePath(`/admin/settlements/${id}`);
    return success(result.lines === null ? "Details corrected." : `Corrected; ${result.lines} statement lines matched again.`);
  });
}

/** Deletes a settlement recorded by mistake and returns to the list. */
export async function deleteSettlementAction(id: string): Promise<void> {
  await adminApi(`/settlements/${id}`, { method: "DELETE" });
  revalidatePath("/admin/settlements");
  redirect("/admin/settlements");
}

/** Links a statement line to a donation by its reference (empty reference = unlink). */
export async function linkItemAction(id: string, itemId: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const reference = String(form.get("donationReference") ?? "").trim();
  return fromApi(async () => {
    await adminApi(`/settlements/${id}/items/${itemId}`, { method: "PATCH", body: { donationReference: reference || null } });
    revalidatePath(`/admin/settlements/${id}`);
    revalidatePath("/admin/settlements");
    return success(reference ? `Linked to ${reference}.` : "Unlinked.");
  });
}

/** Unlinks a statement line from its donation. */
export async function unlinkItemAction(id: string, itemId: string): Promise<void> {
  await adminApi(`/settlements/${id}/items/${itemId}`, { method: "PATCH", body: { donationReference: null } });
  revalidatePath(`/admin/settlements/${id}`);
  revalidatePath("/admin/settlements");
}
