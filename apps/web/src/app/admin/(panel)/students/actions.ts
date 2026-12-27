"use server";

import { RWF_PER_USD } from "@cmp/shared/sponsorship";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/auth/admin-api";
import { studentTag, studentsTag } from "@/content/students";
import { ApiError } from "@/lib/api";
import { failure, success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

type Saved = { id: string; code: string };

function readStudent(form: FormData) {
  return {
    fullName: form.get("fullName"),
    school: form.get("school"),
    className: form.get("className"),
    location: form.get("location"),
    birthYear: form.get("birthYear") ?? "",
    dateOfBirth: form.get("dateOfBirth") ?? "",
    gender: form.get("gender") ?? "",
    fatherName: form.get("fatherName") ?? "",
    motherName: form.get("motherName") ?? "",
    siblings: form.get("siblings") ?? "",
    familyInfo: form.get("familyInfo") ?? "",
    favoriteSubject: form.get("favoriteSubject") ?? "",
    favoriteColour: form.get("favoriteColour") ?? "",
    favoriteFood: form.get("favoriteFood") ?? "",
    favoriteGame: form.get("favoriteGame") ?? "",
    dream: form.get("dream") ?? "",
    background: form.get("background"),
    monthlyAmountUsd: Number(form.get("monthlyAmountUsd") || 0),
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
  if (created) redirect(`/admin/students/${created.code}?created=1`);
  revalidatePath("/admin/students");
  return result;
}

/** Shows or hides one child on the public site (the on/off switch). */
export async function setStudentPublicAction(id: string, code: string, published: boolean): Promise<{ ok: boolean; message?: string }> {
  try {
    await adminApi(`/students/${id}/visibility`, { method: "PATCH", body: { published } });
  } catch (error) {
    if (error instanceof ApiError && error.status !== 500) return { ok: false, message: error.message };
    return { ok: false, message: "We couldn't change that. Try again." };
  }
  updateTag(studentTag(code));
  updateTag(studentsTag);
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${id}`);
  return { ok: true };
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

/** Deletes a child with no money history; otherwise says why not. */
export async function deleteStudentAction(id: string, code: string): Promise<ActionState | void> {
  try {
    await adminApi(`/students/${id}`, { method: "DELETE" });
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return failure(error.message);
    throw error;
  }
  updateTag(studentTag(code));
  updateTag(studentsTag);
  redirect("/admin/students");
}

/** One child as shown in the import preview: every field as text, so staff can correct it before saving. */
export type ImportChild = {
  row: number;
  fullName: string;
  dateOfBirth: string;
  birthYear: string;
  gender: string;
  fatherName: string;
  motherName: string;
  siblings: string;
  familyInfo: string;
  school: string;
  className: string;
  location: string;
  favoriteSubject: string;
  favoriteColour: string;
  favoriteFood: string;
  favoriteGame: string;
  dream: string;
  background: string;
  monthlyAmountUsd: string;
  consent: boolean;
  published: boolean;
};
type RowMessage = { row: number; message: string };
export type PreviewState = { ok: boolean; message?: string; children?: ImportChild[]; errors?: RowMessage[]; warnings?: RowMessage[] };
export type CommitState = { ok: boolean; message?: string; created?: { id: string; fullName: string; code: string; published: boolean }[]; errors?: RowMessage[] };

/** Step 1: read the file and show what is in it. Nothing is saved. */
export async function previewImportAction(form: FormData): Promise<PreviewState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose the filled-in .xlsx file." };
  const body = new FormData();
  body.set("file", file);
  body.set("monthlyAmountUsd", String(form.get("monthlyAmountUsd") ?? ""));
  try {
    const result = await adminApi<{ children: Record<string, unknown>[]; errors: RowMessage[]; warnings: RowMessage[] }>("/students/import/preview", { method: "POST", body });
    const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));
    const children = result.children.map((c): ImportChild => ({
      row: Number(c.row), fullName: text(c.fullName), dateOfBirth: text(c.dateOfBirth), birthYear: text(c.birthYear), gender: text(c.gender),
      fatherName: text(c.fatherName), motherName: text(c.motherName), siblings: text(c.siblings), familyInfo: text(c.familyInfo),
      school: text(c.school), className: text(c.className), location: text(c.location), favoriteSubject: text(c.favoriteSubject),
      favoriteColour: text(c.favoriteColour), favoriteFood: text(c.favoriteFood), favoriteGame: text(c.favoriteGame), dream: text(c.dream),
      background: text(c.background), monthlyAmountUsd: text(c.monthlyAmountUsd), consent: Boolean(c.consent), published: false,
    }));
    return { ok: true, children, errors: result.errors, warnings: result.warnings };
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return { ok: false, message: error.message };
    throw error;
  }
}

/** Step 2: save the rows staff checked (and maybe corrected). */
export async function commitImportAction(children: ImportChild[]): Promise<CommitState> {
  try {
    const result = await adminApi<{ created: { id: string; fullName: string; code: string; published: boolean }[]; errors: RowMessage[] }>("/students/import/commit", { method: "POST", body: { children } });
    updateTag(studentsTag);
    revalidatePath("/admin/students");
    return { ok: true, created: result.created, errors: result.errors };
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

/** Staff type US dollars; the general fund is held in RWF, so the amount is converted at the published rate. */
export async function allocateAction(id: string, code: string, state: ActionState, form: FormData) {
  const usd = Number(String(form.get("amount") ?? "").replace(/[^\d.]/g, ""));
  const converted = new FormData();
  converted.set("amount", String(Math.round(usd * RWF_PER_USD)));
  converted.set("note", String(form.get("note") ?? ""));
  return recordAction((sid) => `/students/${sid}/allocations`)(id, code, state, converted);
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
