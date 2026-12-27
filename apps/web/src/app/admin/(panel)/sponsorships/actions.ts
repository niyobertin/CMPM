"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { failure, success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

function toMinor(amount: string, currency: string): number {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(currency === "RWF" ? value : value * 100);
}

function readAgreement(form: FormData) {
  const currency = String(form.get("currency") ?? "USD");
  return {
    amountMinor: toMinor(String(form.get("amount") ?? ""), currency),
    currency,
    frequency: String(form.get("frequency") ?? "monthly"),
    status: String(form.get("status") ?? "active"),
    startedAt: String(form.get("startedAt") ?? "") || null,
    nextPaymentAt: String(form.get("nextPaymentAt") ?? "") || null,
    notes: String(form.get("notes") ?? "").trim() || null,
  };
}

export async function createSponsorshipAction(_state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi("/sponsorships", {
      method: "POST",
      body: { ...readAgreement(form), sponsorId: form.get("sponsorId"), studentId: form.get("studentId") },
    });
    revalidatePath("/admin/sponsorships");
    revalidatePath("/admin/sponsors");
    return success("Sponsorship created.");
  });
}

export async function updateSponsorshipAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/sponsorships/${id}`, { method: "PATCH", body: readAgreement(form) });
    revalidatePath("/admin/sponsorships");
    revalidatePath(`/admin/sponsorships/${id}`);
    revalidatePath("/admin/sponsors");
    return success("Sponsorship saved.");
  });
}

export async function changeSponsorshipStatusAction(id: string, status: string): Promise<void> {
  await adminApi(`/sponsorships/${id}`, { method: "PATCH", body: { status } });
  revalidatePath("/admin/sponsorships");
  revalidatePath(`/admin/sponsorships/${id}`);
  revalidatePath("/admin/sponsors");
}

function refresh() {
  revalidatePath("/admin/sponsorships");
  revalidatePath("/admin/sponsorships/[id]", "page");
}

export async function sendReminderAction(id: string): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/sponsorships/${id}/reminder`, { method: "POST" });
    refresh();
    return success("Reminder sent.");
  });
}

export async function remindPastDueAction(): Promise<ActionState> {
  return fromApi(async () => {
    const { sent, skipped } = await adminApi<{ sent: number; skipped: number }>("/sponsorships/reminders", { method: "POST" });
    refresh();
    // Nothing sent is shown as a problem, so staff don't think the emails went out.
    return sent ? success("Reminders sent.") : failure(`No reminders sent: ${skipped} already reminded today or cannot be emailed.`);
  });
}

export async function archiveSponsorshipAction(id: string): Promise<void> {
  await adminApi(`/sponsorships/${id}`, { method: "DELETE" });
  revalidatePath("/admin/sponsorships");
  revalidatePath(`/admin/sponsorships/${id}`);
  revalidatePath("/admin/sponsors");
}
