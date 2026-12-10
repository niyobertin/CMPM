import { ArrowRight, CalendarDays, Handshake, Images, Layers, MessageSquareQuote, Newspaper, Target, UsersRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { contentTypes, resources, type ContentType } from "@cmp/shared/resources";
import { Panel } from "@/components/admin/panel";

const typeIcons: Record<ContentType, LucideIcon> = {
  news: Newspaper, events: CalendarDays, programmes: Layers, campaigns: Target,
  testimonials: MessageSquareQuote, team: UsersRound, gallery: Images, partners: Handshake,
};

type Totals = Record<string, { published: number; draft: number }>;

/** Published / drafts per content type, each with a button to manage it. */
export function ContentTable({ totals }: { totals: Totals }) {
  return (
    <Panel className="p-0 sm:p-0">
      <h2 className="px-6 pt-6 pb-4 text-title font-bold text-ink-900">Website content</h2>
      <div className="overflow-x-auto px-3 pb-4 sm:px-5">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-brand-50 text-body font-bold text-ink-900">
              <th className="rounded-l-xl px-4 py-3" colSpan={2}>Content type</th>
              <th className="px-4 py-3 text-center">Published</th>
              <th className="px-4 py-3 text-center">Drafts</th>
              <th className="rounded-r-xl px-4 py-3 text-center">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {contentTypes.map((type) => <Row key={type} type={type} totals={totals[type]} />)}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Row({ type, totals }: { type: ContentType; totals?: { published: number; draft: number } }) {
  const Icon = typeIcons[type];
  return (
    <tr>
      <td className="w-10 py-3 pl-4"><Icon className="size-5 text-ink-500" aria-hidden /></td>
      <td className="py-3 pr-4 font-medium text-ink-900">{resources[type].label}</td>
      <td className="px-4 py-3 text-center text-body font-bold tabular-nums">{totals?.published ?? 0}</td>
      <td className="px-4 py-3 text-center tabular-nums text-ink-600">{totals?.draft ?? 0}</td>
      <td className="px-4 py-3 text-center">
        <Link href={`/admin/content/${type}`} aria-label={`Manage ${resources[type].label}`}
          className="inline-grid size-9 place-items-center rounded-lg border-2 border-brand-700 text-brand-700 transition-colors hover:bg-brand-700 hover:text-white">
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </td>
    </tr>
  );
}
