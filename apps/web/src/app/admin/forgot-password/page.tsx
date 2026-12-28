import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell homeHref="/" backLabel="Back to website">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Forgot your password?</h1>
      <p className="mt-3 mb-8 text-lg leading-relaxed text-ink-600">Enter your staff email and we’ll send a link to choose a new one.</p>
      <ForgotForm />
      <p className="mt-6 border-t border-ink-100 pt-6 text-center text-sm">
        <Link href="/admin/login" className="font-semibold text-brand-700 hover:underline">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
