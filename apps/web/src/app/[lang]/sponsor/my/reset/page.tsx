import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Section } from "@/components/ui/layout";
import { ResetForm } from "../auth-forms";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (token in the link), so it is rendered on request. */
export const instant = false;

type Props = { searchParams: Promise<{ token?: string }> };

export default function ResetPasswordPage(props: Props) {
  return (
    <Section tone="sand">
      <Suspense fallback={<div className="mx-auto h-64 max-w-lg animate-pulse rounded-3xl bg-white" />}>
        <Reset {...props} />
      </Suspense>
    </Section>
  );
}

async function Reset({ searchParams }: Props) {
  const [{ token }, t, locale] = await Promise.all([searchParams, getDictionary(), getLocale()]);
  return (
    <div className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-card sm:p-8">
      <h1 className="mb-6 text-3xl font-extrabold">{t.portal.resetTitle}</h1>
      <ResetForm token={token ?? ""} t={t.portal} locale={locale} />
    </div>
  );
}
