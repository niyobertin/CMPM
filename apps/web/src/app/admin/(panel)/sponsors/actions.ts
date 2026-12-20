"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

function readSponsor(form: FormData) {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  return {
    name: text("name"),
    email: text("email") || null,
    phone: text("phone") || null,
    country: text("country") || null,
    locale: text("locale") || "en",
    organization: text("organization") || null,
    notes: text("notes") || null,
  };
}

export async function createSponsorAction(_state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi("/sponsors", { method: "POST", body: readSponsor(form) });
    revalidatePath("/admin/sponsors");
    return success("Sponsor added.");
  });
}

export async function updateSponsorAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/sponsors/${id}`, { method: "PATCH", body: readSponsor(form) });
    revalidatePath("/admin/sponsors");
    revalidatePath(`/admin/sponsors/${id}`);
    return success("Sponsor saved.");
  });
}

export async function setSponsorActiveAction(id: string, active: boolean): Promise<void> {
  await adminApi(`/sponsors/${id}`, { method: "PATCH", body: { active } });
  revalidatePath("/admin/sponsors");
  revalidatePath(`/admin/sponsors/${id}`);
}

export async function inviteSponsorAction(id: string): Promise<void> {
  await adminApi(`/sponsors/${id}/invite`, { method: "POST" });
  revalidatePath("/admin/sponsors");
  revalidatePath(`/admin/sponsors/${id}`);
}

export async function archiveSponsorAction(id: string): Promise<void> {
  await adminApi(`/sponsors/${id}`, { method: "DELETE" });
  revalidatePath("/admin/sponsors");
  revalidatePath(`/admin/sponsors/${id}`);
}

export async function restoreSponsorAction(id: string): Promise<void> {
  await adminApi(`/sponsors/${id}`, { method: "PATCH", body: { archived: false, active: true } });
  revalidatePath("/admin/sponsors");
  revalidatePath(`/admin/sponsors/${id}`);
}
