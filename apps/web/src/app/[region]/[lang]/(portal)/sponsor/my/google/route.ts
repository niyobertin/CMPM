import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { api } from "@/lib/api";
import { publicUrl } from "@/lib/public-url";
import { beginGoogleSignIn } from "@/lib/google-sign-in";

/** "Continue with Google": sends the visitor to Google's sign-in page. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "en";
  try {
    const { state, challenge } = await beginGoogleSignIn(locale);
    const { url } = await api<{ url: string }>(`/sponsor/google/url?${new URLSearchParams({ state, challenge })}`);
    return NextResponse.redirect(url);
  } catch {
    return NextResponse.redirect(publicUrl(`/${locale}/sponsor/my?google=off`));
  }
}
