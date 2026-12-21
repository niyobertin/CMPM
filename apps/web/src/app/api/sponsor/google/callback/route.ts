import { NextResponse, type NextRequest } from "next/server";
import { api } from "@/lib/api";
import { publicUrl } from "@/lib/public-url";
import { finishGoogleSignIn } from "@/lib/google-sign-in";
import { saveSponsorSession } from "@/lib/sponsor-session";

/** Google sends the visitor back here. The API exchanges the code (with our PKCE verifier) and starts a session. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const pending = await finishGoogleSignIn(query.get("state"));
  const portal = publicUrl(`/${pending?.locale ?? "en"}/sponsor/my`);
  const code = query.get("code");
  if (!pending || !code) {
    portal.searchParams.set("google", "failed");
    return NextResponse.redirect(portal);
  }
  try {
    const session = await api<{ token: string; expiresAt: string }>("/sponsor/google", { method: "POST", body: { code, verifier: pending.verifier, locale: pending.locale } });
    await saveSponsorSession(session.token, session.expiresAt);
  } catch {
    portal.searchParams.set("google", "failed");
  }
  return NextResponse.redirect(portal);
}
