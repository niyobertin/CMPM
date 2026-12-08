import type { Metadata } from "next";
import { can } from "@cmp/shared/permissions";
import { ArrowLeft, CheckCircle2, Printer } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/auth/guard";
import { getLetter, type Letter } from "@/cms/letters-store";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { SubmitButton } from "@/components/admin/submit-button";
import { markLetterDeliveredAction } from "../actions";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Letter" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("sponsorship:read");
  const letter = await getLetter((await params).id);
  if (!letter) notFound();
  return (
    <>
      <Link href="/admin/letters" className="mb-4 inline-flex items-center gap-1 text-body font-semibold text-ink-600 hover:text-ink-900 print:hidden"><ArrowLeft className="size-4" aria-hidden /> All letters</Link>
      <PageHeader title={`Letter to ${letter.childName}`} description={`From ${letter.sponsorName} · ${timeFormat.format(new Date(letter.createdAt))}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <article className="rounded-xl border border-ink-100 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-title font-bold">{letter.subject}</h2>
          <p className="mt-4 text-body leading-relaxed whitespace-pre-line text-ink-800">{letter.body}</p>
          <p className="mt-6 text-body text-ink-500">— {letter.sponsorName}</p>
        </article>
        <LetterSide letter={letter} canWrite={can(user.role, "sponsorship:write")} />
      </div>
    </>
  );
}

function LetterSide({ letter, canWrite }: { letter: Letter; canWrite: boolean }) {
  return (
    <aside className="space-y-4 print:hidden">
      <div className="space-y-3 rounded-xl border border-ink-100 bg-white p-5 text-body shadow-xs">
        <p className="flex items-center justify-between"><span className="text-ink-500">Status</span> <StatusBadge tone={letter.status}>{letter.status}</StatusBadge></p>
        {letter.deliveredAt && <p className="text-ink-600">Delivered {timeFormat.format(new Date(letter.deliveredAt))}</p>}
        <p><span className="text-ink-500">Child</span><br /><Link href={`/admin/students/${letter.studentId}`} className="font-semibold text-brand-700 hover:underline">{letter.childName}</Link><br /><span className="text-ink-500">{[letter.school, letter.className].filter(Boolean).join(" · ")}</span></p>
        <p><span className="text-ink-500">Sponsor</span><br /><span className="font-semibold">{letter.sponsorName}</span>{letter.sponsorEmail && <><br /><a href={`mailto:${letter.sponsorEmail}`} className="text-brand-700 hover:underline">{letter.sponsorEmail}</a></>}</p>
        <p><span className="text-ink-500">Written in</span> <span className="uppercase">{letter.locale}</span></p>
      </div>
      <div className="flex flex-col gap-2">
        <PrintButton><Printer className="size-4" aria-hidden /> Print for the child</PrintButton>
        {canWrite && letter.status !== "delivered" && (
          <form action={markLetterDeliveredAction.bind(null, letter.id)}>
            <SubmitButton className="w-full"><CheckCircle2 className="size-4" aria-hidden /> Mark delivered</SubmitButton>
          </form>
        )}
      </div>
    </aside>
  );
}
