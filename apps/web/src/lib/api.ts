import "server-only";
import { headers } from "next/headers";

/** Error returned by the API, with per-field messages for forms. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

/** True when the backend is configured. Without it the public site serves the built-in sample content. */
export function hasApi(): boolean {
  return Boolean(process.env.API_URL);
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
};

/**
 * The visitor's IP, so the API can rate-limit public forms per person (every request reaches the
 * API from this server's address). Only writes need it; reads may run outside a request (build, cache).
 */
async function visitorIp(method: RequestOptions["method"]): Promise<string | null> {
  if (!method || method === "GET") return null;
  try {
    const incoming = await headers();
    return incoming.get("x-forwarded-for")?.split(",")[0]?.trim() || incoming.get("x-real-ip");
  } catch {
    return null;
  }
}

async function headersFor({ body, token, method }: RequestOptions): Promise<HeadersInit> {
  const ip = await visitorIp(method);
  return {
    ...(body !== undefined && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(process.env.INTERNAL_API_KEY ? { "X-Internal-Key": process.env.INTERNAL_API_KEY } : {}),
    ...(ip ? { "X-Client-IP": ip } : {}),
  };
}

async function errorFrom(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
  return new ApiError(response.status, body.error ?? `Request failed (${response.status})`, body.fields);
}

/** Raw call to the backend (server side only). Throws `ApiError` for non-2xx responses. */
export async function apiResponse(path: string, options: RequestOptions = {}): Promise<Response> {
  if (!hasApi()) throw new ApiError(503, "The API is not configured (API_URL).");
  const body = options.body instanceof FormData ? options.body : options.body === undefined ? undefined : JSON.stringify(options.body);
  const response = await fetch(`${process.env.API_URL}/api/v1${path}`, { method: options.method ?? "GET", headers: await headersFor(options), body, cache: "no-store" });
  if (!response.ok) throw await errorFrom(response);
  return response;
}

/** JSON call to the backend. Returns `undefined` for 204 No Content. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await apiResponse(path, options);
  return (response.status === 204 ? undefined : await response.json()) as T;
}
