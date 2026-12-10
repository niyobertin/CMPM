import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser } from "@/auth/session";
import { siteConfig } from "@/config/site";
import { hasApi } from "@/lib/api";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-50 via-white to-sand-100 px-4 py-12">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src={siteConfig.logo} alt={siteConfig.shortName} {...siteConfig.logoSize} priority className="h-12 w-auto" />
          <h1 className="mt-4 text-heading font-extrabold">Staff sign in</h1>
          <p className="mt-1 text-body text-ink-500">Manage the website content in all four languages.</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          {hasApi() ? <LoginForm /> : <NoDatabase />}
        </div>
      </div>
    </main>
  );
}

function NoDatabase() {
  return (
    <p className="text-body text-ink-600">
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
