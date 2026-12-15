"use server";

import { updateTag } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { projectCategoriesTag } from "@/cms/cache-tags";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** The name in each language (English is required) and, when editing, whether the category is active. */
function bodyFrom(form: FormData, creating: boolean) {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const name = { en: text("name.en"), fr: text("name.fr") || undefined, sw: text("name.sw") || undefined, rw: text("name.rw") || undefined };
  return { name, active: creating ? true : form.get("active") !== "false" };
}

/** Creates (id null) or updates a category; the API validates. The Projects menu and the project form pick it up at once. */
export async function saveCategory(id: string | null, _state: ActionState, form: FormData): Promise<ActionState> {
  const body = bodyFrom(form, id === null);
  return fromApi(async () => {
    await adminApi(id ? `/project-categories/${id}` : "/project-categories", { method: id ? "PUT" : "POST", body });
    updateTag(projectCategoriesTag);
    return success(id ? "Category saved." : "Category added. It now shows in the Projects menu and the project form.");
  });
}

export async function setCategoryActive(id: string, active: boolean): Promise<void> {
  await adminApi(`/project-categories/${id}/active`, { method: "PATCH", body: { active } });
  updateTag(projectCategoriesTag);
}

export async function moveCategoryAction(id: string, direction: "up" | "down"): Promise<void> {
  await adminApi(`/project-categories/${id}/move`, { method: "POST", body: { direction } });
  updateTag(projectCategoriesTag);
}

export async function deleteCategoryAction(id: string): Promise<void> {
  await adminApi(`/project-categories/${id}`, { method: "DELETE" });
  updateTag(projectCategoriesTag);
}
