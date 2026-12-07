"use server";

import { updateTag } from "next/cache";
import { audit } from "@/auth/audit";
import { requirePermission } from "@/auth/guard";
import { saveSettings } from "@/cms/admin-store";
import { settingsTag } from "@/cms/cache-tags";
import { isSettingsKey, settingsGroups } from "@/cms/settings-defs";
import { dataSchema, fieldErrors, readFields } from "@/cms/validation";
import { failure, success, type ActionState } from "../../action-state";

export async function saveSettingsAction(key: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const user = await requirePermission("settings:write");
  if (!isSettingsKey(key)) return failure("Unknown settings group.");
  const group = settingsGroups[key];

  const parsed = dataSchema(group.fields).safeParse(readFields(form, group.fields));
  if (!parsed.success) return failure("Please fix the highlighted fields.", fieldErrors(parsed.error));

  await saveSettings(key, parsed.data as Record<string, unknown>, user.id);
  await audit({ userId: user.id, action: "update", entity: "settings", entityId: key, summary: `Updated ${group.label.toLowerCase()}` });
  updateTag(settingsTag);
  return success("Saved. The website is updated.");
}
