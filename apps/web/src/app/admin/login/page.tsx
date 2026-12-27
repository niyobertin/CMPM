import { IDLE_MINUTES } from "@cmp/shared/session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser } from "@/auth/session";
import { hasApi } from "@/lib/api";
import { AuthShell } from "@/components/layout/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

/** Staff sign-in: the same card as the sponsor portal. Accounts are created by an administrator. */
export default function LoginPage({ searchParams }: { searchParams: Promise<{ idle?: string }> }) {
  return (
    <AuthShell homeHref="/" backLabel="Back to website">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Staff sign in</h1>
      <p className="mt-3 mb-8 text-lg leading-relaxed text-ink-600">Manage donations, sponsorships and the website in all four languages.</p>
      <Suspense>
        <IdleNotice searchParams={searchParams} />
      </Suspense>
      {hasApi() ? <LoginForm /> : <NoDatabase />}
      <p className="mt-6 border-t border-ink-100 pt-6 text-center text-sm text-ink-600">
        No account, or forgot your password? Ask an administrator: accounts are managed in Dashboard → Staff accounts.
      </p>
    </AuthShell>
  );
}

async function IdleNotice({ searchParams }: { searchParams: Promise<{ idle?: string }> }) {
  if (!(await searchParams).idle) return null;
  return <p role="status" className="mb-6 rounded-lg bg-brand-50 px-4 py-3 text-sm text-ink-700">You were signed out after {IDLE_MINUTES} minutes without activity. Please sign in again.</p>;
}

function NoDatabase() {
  return (
    <p className="text-sm text-ink-600">
      The dashboard needs the API. Start <code className="rounded bg-ink-100 px-1">apps/api</code> and set{" "}
      <code className="rounded bg-ink-100 px-1">API_URL</code> in <code className="rounded bg-ink-100 px-1">apps/web/.env.local</code>.
    </p>
  );
}

/** Already signed in? Go straight to the dashboard. */
async function RedirectIfSignedIn() {
  if (hasApi() && (await getSessionUser())) redirect("/admin");
  return null;
}
