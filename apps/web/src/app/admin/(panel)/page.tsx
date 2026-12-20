import { CalendarPlus, FileText, Layers, Mail, PencilLine, ShieldAlert, Users } from "lucide-react";
import Link from "next/link";
import { can } from "@cmp/shared/permissions";
import { requireUser } from "@/auth/guard";
import { getDashboard } from "@/cms/admin-store";
import { buttonStyles } from "@/components/ui/button";
import { StatCard } from "@/components/admin/stat-card";
import { ActivityPanel } from "./dashboard/activity-panel";
import { ContentTable } from "./dashboard/content-table";
import { DonationDashboard } from "./dashboard/donation-dashboard";
import { MessagesPanel } from "./dashboard/messages-panel";
import { SponsorOverview } from "./dashboard/sponsor-overview";

type Params = Record<string, string | undefined>;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Params & { denied?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const denied = params.denied;

  if (can(user.role, "donations:read")) {
    return (
      <>
        {denied && <DeniedBanner />}
        <DonationDashboard params={params} />
      </>
    );
  }
  return <GeneralDashboard canWrite={can(user.role, "content:write")} canInbox={can(user.role, "inbox:read")} canAudit={can(user.role, "audit:read")} denied={Boolean(denied)} />;
}

/** Original content dashboard for roles without donation access. */
async function GeneralDashboard({ canWrite, canInbox, canAudit, denied }: { canWrite: boolean; canInbox: boolean; canAudit: boolean; denied: boolean }) {
  const summary = await getDashboard();
  const totals = Object.values(summary.content);
  const published = totals.reduce((sum, total) => sum + total.published, 0);
  const drafts = totals.reduce((sum, total) => sum + total.draft, 0);

  return (
    <div className="space-y-8">
      <TitleRow canWrite={canWrite} />
      {denied && <DeniedBanner />}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FileText} label="Published items" value={published} href="/admin/content/news" />
        <StatCard icon={Layers} label="Drafts" value={drafts} />
        {canInbox && <StatCard icon={Mail} label="New messages" value={summary.newMessages ?? 0} href="/admin/messages?status=new" />}
        {canInbox && <StatCard icon={Users} label="Newsletter subscribers" value={summary.subscribers ?? 0} href="/admin/subscribers" />}
      </div>
      {summary.sponsorship && <div className="mb-6"><SponsorOverview metrics={summary.sponsorship} /></div>}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <ContentTable totals={summary.content} />
        <div className="space-y-6">
          {canInbox && <MessagesPanel />}
          {canAudit && <ActivityPanel />}
        </div>
      </div>
    </div>
  );
}

function DeniedBanner() {
  return (
    <p role="alert" className="mb-6 flex items-center gap-2 rounded-xl bg-accent-500/10 px-4 py-3 text-body font-semibold text-accent-700">
      <ShieldAlert className="size-4" aria-hidden /> Your role doesn’t include that page. Ask an administrator if you need access.
    </p>
  );
}

function TitleRow({ canWrite }: { canWrite: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-4 sm:gap-6">
      <h1 className="text-heading font-extrabold text-ink-900">Dashboard</h1>
      {canWrite && (
        <>
          <span className="hidden h-10 w-0.5 bg-ink-200 sm:block" aria-hidden />
          <div className="flex flex-wrap gap-3">
            <Link href="/admin/content/news/new" className={buttonStyles({ size: "md", className: "rounded-xl" })}>
              <PencilLine className="size-5" aria-hidden /> New article
            </Link>
            <Link href="/admin/content/events/new" className={buttonStyles({ variant: "outline", size: "md", className: "rounded-xl" })}>
              <CalendarPlus className="size-5" aria-hidden /> Add event
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
