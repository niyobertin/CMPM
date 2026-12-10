import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { AuthFrame } from "../auth-frame";
import { ResetForm } from "../auth-forms";
import { AuthFormSkeleton } from "@/components/sections/loading-skeletons";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (token in the link), so it is rendered on request. */
export const instant = false;

type Props = { searchParams: Promise<{ token?: string }> };

export default function ResetPasswordPage(props: Props) {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <Reset {...props} />
    </Suspense>
  );
}

async function Reset({ searchParams }: Props) {
  const [{ token }, t, locale] = await Promise.all([searchParams, getDictionary(), getLocale()]);
  return (
    <AuthFrame t={t} locale={locale}>
      <h1 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">{t.portal.resetTitle}</h1>
      <ResetForm token={token ?? ""} t={t.portal} locale={locale} />
    </AuthFrame>
  );
}
