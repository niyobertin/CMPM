"use server";

import { textGroups } from "@cmp/shared/texts";
import { updateTag } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { locales } from "@/i18n/config";
import { textsTag } from "@/i18n/dictionaries";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** Saves one group of page texts (all four languages). */
export async function saveTextsAction(groupId: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const group = textGroups.find((g) => g.id === groupId);
  if (!group) return { ok: false, message: "Unknown group." };
  const body = Object.fromEntries(group.texts.map((text) => [text.key, Object.fromEntries(locales.map((locale) => [locale, String(form.get(`${text.key}|${locale}`) ?? "")]))]));
  return fromApi(async () => {
    await adminApi("/texts", { method: "PUT", body });
    updateTag(textsTag);
    return success("Saved. The website shows the new texts now.");
  });
}
