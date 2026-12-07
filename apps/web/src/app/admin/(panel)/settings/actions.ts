"use server";

import { isSettingsKey, settingsGroups } from "@cmp/shared/settings";
import { readFields } from "@cmp/shared/validation";
import { updateTag } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { settingsTag } from "@/cms/cache-tags";
import { failure, success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

export async function saveSettingsAction(key: string, _state: ActionState, form: FormData): Promise<ActionState> {
  if (!isSettingsKey(key)) return failure("Unknown settings group.");
  const result = await fromApi(async () => {
    await adminApi(`/settings/${key}`, { method: "PUT", body: readFields(form, settingsGroups[key].fields) });
    return success("Saved. The website is updated.");
  });
  if (result.ok) updateTag(settingsTag);
  return result;
}
