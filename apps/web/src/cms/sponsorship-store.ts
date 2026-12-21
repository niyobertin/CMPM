import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { StudentActivity, StudentDetail, StudentLetter, StudentList, StudentRecords } from "@/lib/api-types";

export const listStudents = () => adminApi<StudentList>("/students");
export const getStudent = (id: string) => adminApi<StudentDetail>(`/students/${id}`);
export const getStudentRecords = (id: string) => adminApi<StudentRecords>(`/students/${id}/records`);
export const getStudentLetters = (id: string) => adminApi<StudentLetter[]>(`/students/${id}/letters`);
export const getStudentActivity = (id: string) => adminApi<StudentActivity[]>(`/students/${id}/activity`);
