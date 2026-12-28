import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { StudentActivity, StudentDetail, StudentLetter, StudentList, StudentRecords } from "@/lib/api-types";
import type { Paged } from "@/lib/list-pages";

type Listed<T> = { all: T[]; pages: { all: Paged<T> } };

export const listStudents = () => adminApi<StudentList>("/students");
export const getStudent = (id: string, pages = "") => adminApi<StudentDetail>(`/students/${id}${pages}`);
export const getStudentRecords = (id: string, pages = "") => adminApi<StudentRecords>(`/students/${id}/records${pages}`);
export const getStudentLetters = (id: string, pages: string) => adminApi<Listed<StudentLetter>>(`/students/${id}/letters${pages}`);
export const getStudentActivity = (id: string, pages: string) => adminApi<Listed<StudentActivity>>(`/students/${id}/activity${pages}`);
