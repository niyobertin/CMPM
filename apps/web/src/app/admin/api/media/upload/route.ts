import { SESSION_COOKIE_NAME } from "@/auth/cookie";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * Sends a photo or video from the dashboard to the API as it arrives, without buffering it here. Server
 * actions stop at 10 MB, so videos use this route. (On Vercel a request body is capped at 4.5 MB: there, videos
 * go straight to Cloudinary instead, and this route is only used when Cloudinary is not set up.)
 */
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token || !process.env.API_URL) return Response.json({ error: "Please sign in." }, { status: 401 });

  const upstream = await fetch(`${process.env.API_URL}/api/v1/admin/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "X-Internal-Key": process.env.INTERNAL_API_KEY ?? "", "Content-Type": request.headers.get("content-type") ?? "" },
    body: request.body,
    // Required by Node's fetch when the body is a stream.
    duplex: "half",
    cache: "no-store",
  } as RequestInit & { duplex: "half" });
  return new Response(upstream.body, { status: upstream.status, headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" } });
}
