import type { NextRequest } from "next/server";
import { sponsorToken } from "@/lib/sponsor-session";

/**
 * Browser-facing bridge to the sponsor's notification endpoints (the session cookie is httpOnly, so the
 * page cannot send it itself). It only passes the listed paths, and the API decides whose notifications they are.
 */
const allowed = /^(|unread-count|stream|read-all|[0-9a-f-]{36}\/(read|unread))$/i;
const reads = new Set(["", "unread-count", "stream"]);

async function forward(request: NextRequest, path: string[]): Promise<Response> {
  const joined = path.join("/");
  if (!allowed.test(joined) || (request.method === "GET") !== reads.has(joined)) return new Response("Not found", { status: 404 });
  const origin = request.headers.get("origin");
  if (request.method === "POST" && origin && new URL(origin).host !== request.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const token = await sponsorToken();
  if (!token || !process.env.API_URL) return new Response("Please sign in.", { status: 401 });

  const upstream = await fetch(`${process.env.API_URL}/api/v1/sponsor/notifications${joined ? `/${joined}` : ""}${request.nextUrl.search}`, {
    method: request.method,
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Internal-Key": process.env.INTERNAL_API_KEY ?? "",
      ...(request.method === "POST" ? { "Content-Type": "application/json" } : {}),
      ...(request.headers.get("last-event-id") ? { "Last-Event-ID": request.headers.get("last-event-id")! } : {}),
    },
    body: request.method === "POST" ? await request.text() : undefined,
    cache: "no-store",
    signal: request.signal,
  });
  const headers = new Headers({ "Content-Type": upstream.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store, no-transform" });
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
