"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { needCategories, type Need } from "@cmp/shared/sponsorship";
import { adminApi } from "@/auth/admin-api";
import { studentTag, studentsTag } from "@/content/students";
import { ApiError } from "@/lib/api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

type Saved = { id: string; code: string };

function readStudent(form: FormData) {
  const needs: Need[] = needCategories.map((category) => ({
    category,
    label: String(form.get(`need.${category}.label`) ?? ""),
    amount: Number(form.get(`need.${category}.amount`) || 0),
  }));
  return {
    fullName: form.get("fullName"),
    school: form.get("school"),
    className: form.get("className"),
    location: form.get("location"),
    birthYear: form.get("birthYear") ?? "",
    background: form.get("background"),
    needs,
    consent: form.get("consent") === "on",
    published: form.get("published") === "on",
  };
}

/** Creates (id = null) or updates a student profile. */
export async function saveStudentAction(id: string | null, _state: ActionState, form: FormData): Promise<ActionState> {
  let created: Saved | undefined;
  const result = await fromApi(async () => {
    const saved = await adminApi<Saved>(id ? `/students/${id}` : "/students", { method: id ? "PUT" : "POST", body: readStudent(form) });
    updateTag(studentTag(saved.code));
    updateTag(studentsTag);
    if (!id) created = saved;
    return success("Saved.");
  });
  if (created) redirect(`/admin/students/${created.id}?created=1`);
  revalidatePath("/admin/students");
  return result;
}

export async function uploadStudentPhotoAction(id: string, code: string, form: FormData): Promise<{ ok: boolean; message?: string }> {
  const body = new FormData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a photo." };
  body.set("file", file);
  try {
    await adminApi(`/students/${id}/photo`, { method: "POST", body });
    updateTag(studentTag(code));
    updateTag(studentsTag);
    revalidatePath(`/admin/students/${id}`);
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError && error.status !== 500) return { ok: false, message: error.message };
    console.error("Photo upload failed", error);
    return { ok: false, message: "We couldn't upload that photo. Try a different file." };
  }
}

export async function addUpdateAction(id: string, code: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/students/${id}/updates`, { method: "POST", body: { title: form.get("title"), body: form.get("body") } });
    updateTag(studentTag(code));
    revalidatePath(`/admin/students/${id}`);
    return success("Update posted on the child's page.");
  });
}

export async function deleteStudentAction(id: string): Promise<void> {
  await adminApi(`/students/${id}`, { method: "DELETE" });
  updateTag(studentsTag);
  redirect("/admin/students");
}

export type ImportState = ActionState & { created?: number; rowErrors?: { row: number; message: string }[] };

export async function importStudentsAction(_state: ImportState, form: FormData): Promise<ImportState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose the filled-in .xlsx file." };
  const body = new FormData();
  body.set("file", file);
  try {
    const result = await adminApi<{ created: number; errors: { row: number; message: string }[] }>("/students/import", { method: "POST", body });
    updateTag(studentsTag);
    revalidatePath("/admin/students");
    return { ok: true, message: `Imported ${result.created} children.`, created: result.created, rowErrors: result.errors };
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return { ok: false, message: error.message };
    throw error;
  }
}

/** Records (allocations, progress, documents): all return ActionState for the modal forms. */
function recordAction(path: (id: string) => string, method: "POST" = "POST") {
  return async (id: string, code: string, _state: ActionState, form: FormData): Promise<ActionState> =>
    fromApi(async () => {
      await adminApi(path(id), { method, body: Object.fromEntries(form) });
      updateTag(studentTag(code));
      updateTag(studentsTag);
      return success("Saved.");
    });
}

export async function allocateAction(id: string, code: string, state: ActionState, form: FormData) {
  return recordAction((sid) => `/students/${sid}/allocations`)(id, code, state, form);
}

export async function addProgressAction(id: string, code: string, state: ActionState, form: FormData) {
  return recordAction((sid) => `/students/${sid}/progress`)(id, code, state, form);
}

export async function uploadDocumentAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a file.", errors: { file: "Choose a file." } };
  const body = new FormData();
  body.set("file", file);
  body.set("kind", String(form.get("kind") ?? "other"));
  return fromApi(async () => {
    await adminApi(`/students/${id}/documents`, { method: "POST", body });
    return success("Uploaded.");
  });
}

export async function deleteRecordAction(id: string, kind: "progress" | "documents", recordId: string): Promise<void> {
  await adminApi(`/students/${id}/${kind}/${recordId}`, { method: "DELETE" });
  revalidatePath(`/admin/students/${id}`);
}
