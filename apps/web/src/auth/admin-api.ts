import "server-only";
import { redirect } from "next/navigation";
import { api, apiResponse, ApiError } from "@/lib/api";
import { sessionToken } from "./session";

type Options = Parameters<typeof api>[1];

/** Sends signed-out users to the login page and users without permission to the dashboard. */
function handleAuthErrors(error: unknown): never {
  if (error instanceof ApiError && error.status === 401) redirect("/admin/login");
  if (error instanceof ApiError && error.status === 403) redirect("/admin?denied=1");
  throw error;
}

/** Calls `/admin…` on the API as the signed-in staff member. */
export async function adminApi<T>(path: string, options: Options = {}): Promise<T> {
  const token = await sessionToken();
  return api<T>(`/admin${path}`, { ...options, token }).catch(handleAuthErrors);
}

export async function adminApiResponse(path: string): Promise<Response> {
  const token = await sessionToken();
  return apiResponse(`/admin${path}`, { token }).catch(handleAuthErrors);
}
