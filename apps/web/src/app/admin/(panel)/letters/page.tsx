import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { letterStatuses, listLetters, type Letter, type LetterStatus } from "@/cms/letters-store";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Letters to children" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });
const filters: { label: string; status?: LetterStatus }[] = [{ label: "All" }, { label: "New", status: "new" }, { label: "Read", status: "read" }, { label: "Delivered", status: "delivered" }];

export default async function LettersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("sponsorship:read");
  const { status } = await searchParams;
  const current = letterStatuses.find((s) => s === status);
  const letters = await listLetters(current);
  return (
    <>
      <PageHeader title="Letters to children" description="Letters sponsors write from their sponsor page. Read each one, give it to the child (printed or read aloud), then mark it delivered — the sponsor is told by email." />
      <nav aria-label="Filter letters" className="mb-4 flex gap-2">
        {filters.map((filter) => (
          <Link key={filter.label} href={filter.status ? `/admin/letters?status=${filter.status}` : "/admin/letters"} className={cn("rounded-full px-3 py-1 text-sm font-semibold", filter.status === current ? "bg-ink-900 text-white" : "bg-white text-ink-600 hover:bg-ink-100")}>
            {filter.label}
          </Link>
        ))}
      </nav>
      {letters.length === 0 ? <p className="rounded-xl border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">No letters.</p> : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
          {letters.map((letter) => <LetterRow key={letter.id} letter={letter} />)}
        </ul>
      )}
    </>
  );
}

function LetterRow({ letter }: { letter: Letter }) {
  return (
    <li>
      <Link href={`/admin/letters/${letter.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-ink-50 sm:px-5">
        <StatusBadge tone={letter.status}>{letter.status}</StatusBadge>
        <span className={cn("text-sm", letter.status === "new" && "font-semibold")}>To <strong>{letter.childName}</strong> from {letter.sponsorName}</span>
        <span className="min-w-0 flex-1 truncate text-sm text-ink-500">· {letter.subject}</span>
        <span className="text-xs text-ink-500">{timeFormat.format(new Date(letter.createdAt))}</span>
      </Link>
    </li>
  );
}
