import type { Metadata } from "next";
import { Download, Send, UserMinus, UserPlus, Users } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { requirePermission } from "@/auth/guard";
import { listNewsletters, listSubscribers } from "@/cms/inbox-store";
import { PageHeader } from "@/components/admin/page-header";
import { buttonStyles } from "@/components/ui/button";
import { NewsletterButton } from "./newsletter-modal";
import { NewsletterHistory } from "./newsletter-history";
import { NewsletterTabs, type NewsletterTab } from "./newsletter-tabs";
import { SubscribersTable } from "./subscribers-table";

export const metadata: Metadata = { title: "Newsletter" };

/** Active subscribers per language, and in total, for the "Send to" choice. */
function audienceCounts(subscribers: { locale: string; active: boolean }[]): Record<string, number> {
  const active = subscribers.filter((s) => s.active);
  const counts: Record<string, number> = { all: active.length };
  for (const s of active) counts[s.locale] = (counts[s.locale] ?? 0) + 1;
  return counts;
}

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function NewsletterPage({ searchParams }: Props) {
  await requirePermission("inbox:read");
  const [subscribers, { campaigns, emailMode }, params] = await Promise.all([listSubscribers(), listNewsletters(), searchParams]);
  const current: NewsletterTab = params.tab === "sent" ? "sent" : "subscribers";
  const active = subscribers.filter((s) => s.active).length;
  const view = await readListView(params);
  const filtered = view.period !== "all";
  const joined = applyListView(subscribers, view, (s) => s.createdAt);
  const sent = applyListView(campaigns, view, (c) => c.sentAt ?? c.createdAt);
  const joinedPage = pageFromParams(joined, params);
  const sentPage = pageFromParams(sent, params);
  const page = current === "sent" ? sentPage : joinedPage;
  const keep = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !["tab", "page"].includes(e[0]) && Boolean(e[1]))).toString();

  return (
    <>
      <PageHeader
        title="Newsletter"
        description={`${active} active ${active === 1 ? "subscriber" : "subscribers"} of ${subscribers.length} · ${campaigns.length} ${campaigns.length === 1 ? "newsletter" : "newsletters"} sent.`}
        actions={
          <>
            <NewsletterButton disabled={emailMode === "off"} counts={audienceCounts(subscribers)} />
            <a href="/admin/subscribers/export" download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Export CSV
            </a>
          </>
        }
      />
      {emailMode === "preview" && <p className="mb-4 rounded-xl bg-sky-50 px-4 py-3 text-body text-ink-700">Development mode: emails are saved as files on the server (.mail folder), not sent.</p>}
      <StatGrid>
        <StatCard icon={Users} label="Active subscribers" value={active} hint={`of ${subscribers.length} in total`} />
        <StatCard icon={UserPlus} label={filtered ? "Joined in this period" : "Joined this month"} value={filtered ? joined.length : applyListView(subscribers, { period: "month", sort: "newest" }, (s) => s.createdAt).length} tone="sky" />
        <StatCard icon={UserMinus} label="Unsubscribed" value={subscribers.length - active} tone="ink" />
        <StatCard icon={Send} label={filtered ? "Sent in this period" : "Newsletters sent"} value={sent.length} hint={`${sent.reduce((n, c) => n + c.delivered, 0)} emails delivered`} tone="accent" />
      </StatGrid>
      <NewsletterTabs current={current} counts={{ subscribers: joined.length, sent: sent.length }} keep={keep} />
      <ListControls params={params} shown={current === "sent" ? sent.length : joined.length} total={current === "sent" ? campaigns.length : subscribers.length} dateLabel={current === "sent" ? "sent" : "joined"} />
      {current === "sent" ? <NewsletterHistory campaigns={sentPage.shown} offset={sentPage.offset} filtered={filtered} /> : <SubscribersTable subscribers={joinedPage.shown} offset={joinedPage.offset} filtered={filtered} />}
      <UrlPagination params={params} page={page.page} pageSize={page.pageSize} total={current === "sent" ? sent.length : joined.length} />
    </>
  );
}
