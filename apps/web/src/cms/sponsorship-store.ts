import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { StudentDetail, StudentList } from "@/lib/api-types";

export const listStudents = () => adminApi<StudentList>("/students");
export const getStudent = (id: string) => adminApi<StudentDetail>(`/students/${id}`);
