"use server";

import { api, ApiError, hasApi } from "@/lib/api";
import { isBot, readLocale } from "@/lib/form-data";

export type GiftState = { status: "idle" | "success" | "error"; reference?: string; fields?: Record<string, string> };

/** Sends an in-kind gift offer to the API, which records it for staff follow-up. */
export async function offerGift(_state: GiftState, form: FormData): Promise<GiftState> {
  if (isBot(form)) return { status: "success", reference: "—" };
  if (!hasApi()) return { status: "error" };
  try {
    const { reference } = await api<{ reference: string }>("/gifts", { method: "POST", body: { ...Object.fromEntries(form), locale: readLocale(form) } });
    return { status: "success", reference };
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { status: "error", fields: error.fields };
    throw error;
  }
}
