"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { ApiError } from "@/lib/api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

const json = (path: string, message: string) => async (_state: ActionState, form: FormData): Promise<ActionState> =>
  fromApi(async () => {
    await adminApi(path, { method: "POST", body: Object.fromEntries(form) });
    revalidatePath("/admin/sms", "layout");
    return success(message);
  });

export async function addContactAction(state: ActionState, form: FormData) {
  return json("/sms/contacts", "Contact saved.")(state, form);
}

export async function addGroupAction(state: ActionState, form: FormData) {
  return json("/sms/groups", "Group created.")(state, form);
}

export async function addTemplateAction(state: ActionState, form: FormData) {
  return json("/sms/templates", "Template saved.")(state, form);
}

export async function sendCampaignAction(state: ActionState, form: FormData) {
  return json("/sms/campaigns", "Sending started.")(state, form);
}

export type SmsImportState = ActionState & { rowErrors?: { row: number; message: string }[] };

export async function importContactsAction(_state: SmsImportState, form: FormData): Promise<SmsImportState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a file." };
  const body = new FormData();
  body.set("file", file);
  try {
    const result = await adminApi<{ created: number; updated: number; errors: { row: number; message: string }[] }>("/sms/contacts/import", { method: "POST", body });
    revalidatePath("/admin/sms", "layout");
    return { ok: true, message: `${result.created} new and ${result.updated} updated contacts.`, rowErrors: result.errors };
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return { ok: false, message: error.message };
    throw error;
  }
}

export async function setOptOutAction(id: string, optedOut: boolean): Promise<void> {
  await adminApi(`/sms/contacts/${id}`, { method: "PATCH", body: { optedOut } });
  revalidatePath("/admin/sms/contacts");
}

export async function deleteTemplateAction(id: string): Promise<void> {
  await adminApi(`/sms/templates/${id}`, { method: "DELETE" });
  revalidatePath("/admin/sms");
}
