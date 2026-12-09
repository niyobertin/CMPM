import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MailCheck, MailOpen, Send } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyList } from "@/components/admin/empty-list";
import { requirePermission } from "@/auth/guard";
import { letterStatuses, listLetters, type Letter, type LetterStatus } from "@/cms/letters-store";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Letters to children" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

export default async function LettersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission("sponsorship:read");
  const params = await searchParams;
  const current = letterStatuses.find((s) => s === params.status);
  const inPeriod = applyListView(await listLetters(), await readListView(params), (l) => l.createdAt);
  const letters = current ? inPeriod.filter((l) => l.status === current) : inPeriod;
  const count = (s: LetterStatus) => inPeriod.filter((l) => l.status === s).length;
  const { shown, page, pageSize, offset } = pageFromParams(letters, params);
  return (
    <>
      <PageHeader title="Letters to children" description="Letters sponsors write from their sponsor page. Read each one, give it to the child (printed or read aloud), then mark it delivered — the sponsor is told by email." />
      <StatGrid>
        <StatCard icon={Mail} label="Letters" value={inPeriod.length} />
        <StatCard icon={Send} label="New, not read yet" value={count("new")} tone={count("new") ? "accent" : "ink"} />
        <StatCard icon={MailOpen} label="Read, to deliver" value={count("read")} tone="sky" />
        <StatCard icon={MailCheck} label="Delivered" value={count("delivered")} />
      </StatGrid>
      <ListControls params={params} statuses={letterStatuses.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} shown={letters.length} total={inPeriod.length} dateLabel="written" />
      {letters.length === 0 ? <EmptyList icon={Mail} title="No letters yet" description="Letters sponsors write from their sponsor page will appear here for you to deliver." filtered={Boolean(current || params.period)} clearHref="/admin/letters" /> : (
        <>
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
            {shown.map((letter, i) => <LetterRow key={letter.id} letter={letter} n={offset + i + 1} />)}
          </ul>
          <UrlPagination params={params} page={page} pageSize={pageSize} total={letters.length} />
        </>
      )}
    </>
  );
}

function LetterRow({ letter, n }: { letter: Letter; n: number }) {
  return (
    <li>
      <Link href={`/admin/letters/${letter.id}`} className="flex items-center gap-3 px-4 py-3 whitespace-nowrap hover:bg-ink-50 sm:px-5">
        <span className="w-6 text-caption font-semibold text-ink-400 tabular-nums">{n}</span>
        <StatusBadge tone={letter.status}>{letter.status}</StatusBadge>
        <span className={cn("truncate text-body", letter.status === "new" && "font-semibold")}>To <strong>{letter.childName}</strong> from {letter.sponsorName}</span>
        <span className="min-w-0 flex-1 truncate text-body text-ink-500">· {letter.subject}</span>
        <span className="shrink-0 text-caption text-ink-500">{timeFormat.format(new Date(letter.createdAt))}</span>
      </Link>
    </li>
  );
}
