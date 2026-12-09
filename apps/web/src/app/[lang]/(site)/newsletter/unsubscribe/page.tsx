import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary } from "@/i18n/dictionaries";
import { Section } from "@/components/ui/layout";
import { UnsubscribeForm } from "./unsubscribe-form";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { trail } from "@/lib/trail";

export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ e?: string; t?: string }> };

/** Target of the unsubscribe link in every newsletter; asks for one click to confirm. */
export default function UnsubscribePage(props: Props) {
  return (
    <Section>
      <div className="mx-auto max-w-xl rounded-3xl border border-ink-100 bg-white p-8 shadow-card">
        <Suspense>
          <Unsubscribe {...props} />
        </Suspense>
      </div>
    </Section>
  );
}

async function Unsubscribe({ searchParams }: Props) {
  const [{ e = "", t: token = "" }, t] = await Promise.all([searchParams, getDictionary()]);
  return (
    <>
      <Breadcrumbs {...trail(t, t.newsletter.unsubscribeTitle)} className="mb-6" />
      <h1 className="mb-4 text-2xl font-extrabold">{t.newsletter.unsubscribeTitle}</h1>
      {e && token ? <UnsubscribeForm email={e} token={token} t={t.newsletter} /> : <p className="text-danger">{t.newsletter.invalid}</p>}
    </>
  );
}
