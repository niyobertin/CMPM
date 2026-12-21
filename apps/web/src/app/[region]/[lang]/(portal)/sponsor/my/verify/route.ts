import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { api } from "@/lib/api";
import { publicUrl } from "@/lib/public-url";
import { saveSponsorSession } from "@/lib/sponsor-session";

/** Target of the emailed sign-in link: exchanges it (once) for a session cookie, then opens the portal. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "en";
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const portal = publicUrl(`/${locale}/sponsor/my`);
  try {
    const session = await api<{ token: string; expiresAt: string }>("/sponsor/session", { method: "POST", body: { token } });
    await saveSponsorSession(session.token, session.expiresAt);
  } catch {
    portal.searchParams.set("expired", "1");
  }
  return NextResponse.redirect(portal);
}
