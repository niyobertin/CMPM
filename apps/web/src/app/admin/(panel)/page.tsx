import { ArrowRight, Mail, ShieldAlert, Users } from "lucide-react";
import Link from "next/link";
import { requireUser } from "@/auth/guard";
import { can } from "@/auth/permissions";
import { countEntriesByType } from "@/cms/admin-store";
import { countActiveSubscribers, countNewMessages, listAudit, listMessages } from "@/cms/inbox-store";
import { contentTypes, resources } from "@/cms/resources";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const canInbox = can(user.role, "inbox:read");
  const [totals, newMessages, subscribers] = await Promise.all([
    countEntriesByType(),
    canInbox ? countNewMessages() : 0,
    canInbox ? countActiveSubscribers() : 0,
  ]);

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Everything you change here appears on the website in all four languages." />
      {denied && (
        <p role="alert" className="mb-6 flex items-center gap-2 rounded-lg bg-accent-500/10 px-4 py-3 text-sm font-semibold text-accent-700">
          <ShieldAlert className="size-4" aria-hidden /> Your role doesn’t include that page. Ask an administrator if you need access.
        </p>
      )}
      {canInbox && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <StatCard href="/admin/messages" icon={Mail} label="New contact messages" value={newMessages} />
          <StatCard href="/admin/subscribers" icon={Users} label="Newsletter subscribers" value={subscribers} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Website content" description="Published / drafts">
          <ul className="divide-y divide-ink-100">
            {contentTypes.map((type) => (
              <li key={type}>
                <Link href={`/admin/content/${type}`} className="flex items-center justify-between py-2.5 text-sm hover:text-brand-700">
                  <span className="font-medium">{resources[type].label}</span>
                  <span className="text-ink-500">
                    <strong className="text-ink-900">{totals[type]?.published ?? 0}</strong> / {totals[type]?.draft ?? 0}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        {canInbox && <RecentMessages />}
        {can(user.role, "audit:read") && <RecentActivity />}
      </div>
    </>
  );
}

type StatCardProps = { href: string; icon: typeof Mail; label: string; value: number };

function StatCard({ href, icon: Icon, label, value }: StatCardProps) {
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-xl border border-ink-100 bg-white p-5 shadow-xs transition hover:shadow-card">
      <span className="rounded-xl bg-brand-50 p-3 text-brand-700">
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="flex-1">
        <span className="block text-3xl font-extrabold">{value}</span>
        <span className="text-sm text-ink-600">{label}</span>
      </span>
      <ArrowRight className="size-5 text-ink-300 transition group-hover:translate-x-1 group-hover:text-brand-700" aria-hidden />
    </Link>
  );
}

async function RecentMessages() {
  const messages = (await listMessages()).slice(0, 5);
  return (
    <Panel title="Latest messages" actions={<Link href="/admin/messages" className="text-sm font-semibold text-brand-700 hover:underline">All messages</Link>}>
      {messages.length === 0 ? (
        <p className="text-sm text-ink-500">No messages yet.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {messages.map((message) => (
            <li key={message.id} className="py-2.5 text-sm">
              <p className="font-semibold">
                {message.name} {message.status === "new" && <span className="ml-1 rounded-full bg-accent-500/15 px-2 text-xs text-accent-700">New</span>}
              </p>
              <p className="truncate text-ink-600">{message.message}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function RecentActivity() {
  const events = await listAudit(8);
  return (
    <Panel title="Recent activity" actions={<Link href="/admin/audit" className="text-sm font-semibold text-brand-700 hover:underline">Audit log</Link>}>
      <ul className="space-y-2.5 text-sm">
        {events.map((event) => (
          <li key={event.id}>
            <p>{event.summary}</p>
            <p className="text-xs text-ink-500">
              {event.userName ?? "System"} · {timeFormat.format(event.createdAt)}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
