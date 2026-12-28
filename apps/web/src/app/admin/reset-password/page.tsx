import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/layout/auth-shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ token?: string }> };

export default function ResetPasswordPage({ searchParams }: Props) {
  return (
    <AuthShell homeHref="/" backLabel="Back to website">
      <h1 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">Choose a new password</h1>
      <Suspense>
        <FromLink searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function FromLink({ searchParams }: Props) {
  const { token } = await searchParams;
  if (token) return <ResetForm token={token} />;
  return <p className="text-ink-600">This link is incomplete. <Link href="/admin/forgot-password" className="font-semibold text-brand-700 hover:underline">Ask for a new one</Link>.</p>;
}
