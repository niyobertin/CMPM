import { SESSION_COOKIE_NAME } from "@/auth/cookie";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * Browser-facing bridge to the API's notification endpoints. The session lives in an httpOnly cookie that page
 * scripts cannot read, so the bell calls this route, which adds the token. Only the paths below pass through.
 */
const allowed = /^(|stream|read-all|bulk|test|[0-9a-f-]{36}\/(read|unread|archive))$/i;

async function forward(request: NextRequest, path: string[]): Promise<Response> {
  const joined = path.join("/");
  const method = request.method;
  if (!allowed.test(joined) || (method === "GET") !== (joined === "" || joined === "stream")) return new Response("Not found", { status: 404 });
  if (method === "POST" && request.headers.get("origin") && new URL(request.headers.get("origin")!).host !== request.headers.get("host")) {
    return new Response("Forbidden", { status: 403 });
  }
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token || !process.env.API_URL) return new Response("Please sign in.", { status: 401 });

  const upstream = await fetch(`${process.env.API_URL}/api/v1/admin/notifications${joined ? `/${joined}` : ""}${request.nextUrl.search}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Internal-Key": process.env.INTERNAL_API_KEY ?? "",
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
      ...(request.headers.get("last-event-id") ? { "Last-Event-ID": request.headers.get("last-event-id")! } : {}),
    },
    body: method === "POST" ? await request.text() : undefined,
    cache: "no-store",
    signal: request.signal,
  });
  const headers = new Headers({ "Content-Type": upstream.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store, no-transform" });
  if (joined === "stream") headers.set("X-Accel-Buffering", "no");
  return new Response(upstream.body, { status: upstream.status, headers });
}

type Context = { params: Promise<{ path?: string[] }> };

export const maxDuration = 300;

export async function GET(request: NextRequest, { params }: Context) {
  return forward(request, (await params).path ?? []);
}

export async function POST(request: NextRequest, { params }: Context) {
  return forward(request, (await params).path ?? []);
}
