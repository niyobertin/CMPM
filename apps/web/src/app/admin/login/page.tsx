import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/auth/session";
import { siteConfig } from "@/config/site";
import { hasDatabase } from "@/db/client";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (hasDatabase() && (await getSessionUser())) redirect("/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-50 via-white to-sand-100 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src={siteConfig.logo} alt={siteConfig.shortName} width={852} height={544} priority className="h-16 w-auto" />
          <h1 className="mt-4 text-xl font-extrabold">Staff sign in</h1>
          <p className="mt-1 text-sm text-ink-500">Manage the website content in all four languages.</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          {hasDatabase() ? <LoginForm /> : <NoDatabase />}
        </div>
      </div>
    </main>
  );
}

function NoDatabase() {
  return (
    <p className="text-sm text-ink-600">
      The dashboard needs a database. Set <code className="rounded bg-ink-100 px-1">DATABASE_URL</code>, then run{" "}
      <code className="rounded bg-ink-100 px-1">pnpm db:migrate</code> and <code className="rounded bg-ink-100 px-1">pnpm db:seed</code>.
    </p>
  );
}
