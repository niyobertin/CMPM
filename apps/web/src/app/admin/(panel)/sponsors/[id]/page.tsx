import { ListPager } from "@/components/ui/list-pager";
import { pagesQuery } from "@/lib/list-pages";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  Clock,
  HandCoins,
  HeartHandshake,
  Mail,
  MailCheck,
  Phone,
  Power,
  RotateCcw,
  Users,
} from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { getSponsor } from "@/cms/sponsors-store";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EmptyList } from "@/components/admin/empty-list";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { StatusBadge, type BadgeTone } from "@/components/admin/status-badge";
import { ApiError } from "@/lib/api";
import type { SponsorDetail } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { archiveSponsorAction, inviteSponsorAction, restoreSponsorAction, setSponsorActiveAction } from "../actions";
import { accountTypeLabels, formatTotals, initials, longDate, paymentStatusLabels, shortDate, sponsorStatusLabels } from "../format";
import { EditSponsorButton } from "../sponsor-form";
import { statusTone, paymentTone, sponsorshipStatusTone } from "../tones";

export const metadata: Metadata = { title: "Sponsor" };

type Tab = "overview" | "children" | "payments" | "letters" | "activity";
const tabs: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "children", label: "Sponsored children" },
  { id: "payments", label: "Payments" },
  { id: "letters", label: "Letters" },
  { id: "activity", label: "Activity" },
];

type Query = Record<string, string | undefined>;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function SponsorDetailPage({ params, searchParams }: Props) {
  const user = await requirePermission("sponsorship:read");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const detail = await getSponsor(id, pagesQuery(query, ["sponsorships", "children", "payments", "letters", "activity"])).catch((error) => {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const sponsor = detail.sponsor;
  const canWrite = can(user.role, "sponsorship:write");
  const tab = tabs.some((item) => item.id === query.tab) ? (query.tab as Tab) : "overview";
  const archived = sponsor.status === "archived";

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <span className="grid size-10 place-items-center rounded-full bg-brand-50 text-body font-bold text-brand-700">{initials(sponsor.name)}</span>
            <span className="font-mono text-caption text-ink-600">SP-{sponsor.id.slice(0, 8).toUpperCase()}</span>
            <StatusBadge tone={statusTone[sponsor.status] ?? "draft"}>{sponsorStatusLabels[sponsor.status] ?? sponsor.status}</StatusBadge>
            <StatusBadge tone={sponsor.accountType === "registered" ? "approved" : "draft"}>{accountTypeLabels[sponsor.accountType]}</StatusBadge>
          </span>
        }
        title={sponsor.name}
        description={[sponsor.email ?? "No email", sponsor.country, `Sponsor since ${shortDate(sponsor.createdAt)}`].filter(Boolean).join(" · ")}
        actions={
          canWrite && (
            <>
              <EditSponsorButton sponsor={sponsor} />
              {!archived && sponsor.email && (
                <ActionButton action={inviteSponsorAction.bind(null, sponsor.id)} success={`Invitation sent to ${sponsor.email}.`} variant="outline">
                  <Mail className="size-4" aria-hidden /> Send invitation
                </ActionButton>
              )}
              {!archived && sponsor.accountType === "registered" && (
                <ActionButton
                  action={setSponsorActiveAction.bind(null, sponsor.id, !sponsor.accountActive)}
                  success={sponsor.accountActive ? "Portal access deactivated." : "Portal access activated."}
                  variant="outline"
                >
                  <Power className="size-4" aria-hidden /> {sponsor.accountActive ? "Deactivate" : "Activate"}
                </ActionButton>
              )}
              {archived ? (
                <ActionButton action={restoreSponsorAction.bind(null, sponsor.id)} success="Sponsor restored." variant="outline">
                  <RotateCcw className="size-4" aria-hidden /> Restore
                </ActionButton>
              ) : (
                <form>
                  <ConfirmButton
                    message={`Archive ${sponsor.name}? Their history, gifts and letters are kept, and they can be restored later.`}
                    title="Archive sponsor"
                    confirmLabel="Archive"
                    pendingLabel="Archiving…"
                    successMessage="Sponsor archived."
                    formAction={archiveSponsorAction.bind(null, sponsor.id)}
                    className="text-danger"
                  >
                    <Archive className="size-4" aria-hidden /> Archive
                  </ConfirmButton>
                </form>
              )}
            </>
          )
        }
      />

      <StatGrid>
        <StatCard icon={Users} label="Active children" value={detail.summary.activeChildren} href="#children" />
        <StatCard icon={HandCoins} label="Monthly pledge" value={formatTotals(detail.summary.monthlyPledges, "—")} tone="accent" />
        <StatCard icon={CheckCircle2} label="Total paid" value={formatTotals(detail.summary.totalPaid, "—")} tone="sky" />
        <StatCard icon={Clock} label="Outstanding this month" value={formatTotals(detail.summary.outstanding, "None")} tone={detail.summary.outstanding.length ? "danger" : "ink"} />
      </StatGrid>

      <nav aria-label="Sponsor sections" className="mb-5 flex gap-1 overflow-x-auto border-b border-ink-100">
        {tabs.map((item) => (
          <Link key={item.id} href={`/admin/sponsors/${sponsor.id}${item.id === "overview" ? "" : `?tab=${item.id}`}`}
            aria-current={tab === item.id ? "page" : undefined}
            className={cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-body font-semibold transition-colors", tab === item.id ? "border-brand-700 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-900")}>
            {item.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" && <Overview detail={detail} query={query} />}
      {tab === "children" && <ChildrenTab detail={detail} query={query} />}
      {tab === "payments" && <PaymentsTab detail={detail} query={query} />}
      {tab === "letters" && <LettersTab detail={detail} query={query} />}
      {tab === "activity" && <ActivityTab detail={detail} query={query} />}
    </>
  );
}

function Overview({ detail, query }: { detail: SponsorDetail; query: Query }) {
  const { sponsor, sponsorships } = detail;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <Panel title="Sponsorships" description="Agreements between this sponsor and the children they support.">
          {sponsorships.length === 0 ? (
            <EmptyList icon={HeartHandshake} variant="bare" title="No sponsorships yet" description="Create one under Sponsorships, or wait for the sponsor's first gift to a child." />
          ) : (
            <><div className="overflow-x-auto"><table className="w-full text-left text-[13px] whitespace-nowrap"><thead className="text-[11px] font-bold tracking-wide text-ink-500 uppercase">
                  <tr>
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Child</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Frequency</th>
                    <th className="py-2 pr-3">Payment</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead><tbody className="divide-y divide-ink-100">
                  {detail.pages.sponsorships.items.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3 font-mono text-caption">{row.reference}</td>
                      <td className="py-2.5 pr-3">
                        <Link href={`/admin/students/${row.child.code}`} className="font-semibold text-brand-700 hover:underline">{row.child.fullName}</Link>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{formatTotals([{ currency: row.currency, amountMinor: row.amountMinor }])}</td>
                      <td className="py-2.5 pr-3 capitalize">{row.frequency}</td>
                      <td className="py-2.5 pr-3"><StatusBadge tone={paymentTone[row.paymentStatus]}>{paymentStatusLabels[row.paymentStatus]}</StatusBadge></td>
                      <td className="py-2.5"><StatusBadge tone={sponsorshipStatusTone[row.status] ?? "draft"}>{sponsorStatusLabels[row.status] ?? row.status}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody></table></div>
<ListPager params={query} name="sponsorships" list={detail.pages.sponsorships} /></>
          )}
        </Panel>
        <Panel title="Contact and profile">
          <dl className="grid gap-4 text-body sm:grid-cols-2">
            <Detail label="Email" value={sponsor.email} icon={Mail} />
            <Detail label="Phone" value={sponsor.phone} icon={Phone} />
            <Detail label="Country" value={sponsor.country} />
            <Detail label="Organization" value={sponsor.organization} />
            <Detail label="Language" value={sponsor.locale.toUpperCase()} />
            <Detail label="Profile type" value={sponsor.type} />
            <div className="sm:col-span-2">
              <dt className="text-caption text-ink-500">Internal notes</dt>
              <dd className="mt-1 whitespace-pre-line text-ink-800">{sponsor.notes || "—"}</dd>
            </div>
          </dl>
        </Panel>
      </div>
      <aside className="space-y-6">
        <Panel title="Portal account">
          {sponsor.accountId ? (
            <dl className="space-y-3 text-body">
              <Detail label="Status" value={sponsor.accountActive ? "Active" : "Deactivated"} />
              <Detail label="Email confirmed" value={sponsor.verified ? "Yes" : "Not yet"} icon={sponsor.verified ? MailCheck : undefined} />
              <Detail label="Google sign-in" value={sponsor.google ? "Linked" : "No"} />
              <Detail label="Account created" value={longDate(sponsor.accountCreatedAt)} />
              <Detail label="Last sign-in" value={sponsor.lastLoginAt ? longDate(sponsor.lastLoginAt) : "Never"} />
            </dl>
          ) : (
            <p className="text-body text-ink-600">Guest sponsor — no portal account yet. Send an invitation so they can see their children, gifts and receipts; their existing history is linked automatically.</p>
          )}
        </Panel>
        <Panel title="Giving snapshot">
          <dl className="space-y-3 text-body">
            <Detail label="Confirmed gifts" value={String(sponsor.gifts)} icon={CalendarDays} />
            <Detail label="Pending attempts" value={String(sponsor.pendingAttempts)} icon={Clock} />
            <Detail label="Last gift" value={shortDate(sponsor.lastGiftAt)} />
            <Detail label="Children supported" value={`${sponsor.activeChildren} active of ${sponsor.children}`} />
          </dl>
        </Panel>
      </aside>
    </div>
  );
}

function ChildrenTab({ detail, query }: { detail: SponsorDetail; query: Query }) {
  if (detail.children.length === 0) {
    return <EmptyList icon={Users} title="No sponsored children yet" description="Children appear here once a sponsorship is created or a gift is given for them." />;
  }
  return (
    <Panel>
      <div className="overflow-x-auto"><table className="w-full text-left text-[13px] whitespace-nowrap"><thead className="text-[11px] font-bold tracking-wide text-ink-500 uppercase">
            <tr>
              <th className="py-2 pr-3">Child</th>
              <th className="py-2 pr-3">Code</th>
              <th className="py-2 pr-3">School</th>
              <th className="py-2 pr-3">Grade</th>
              <th className="py-2 pr-3">Amount</th>
              <th className="py-2 pr-3">Frequency</th>
              <th className="py-2">Status</th>
            </tr>
          </thead><tbody className="divide-y divide-ink-100">
            {detail.pages.children.items.map((child) => (
              <tr key={child.id}>
                <td className="py-2.5 pr-3 font-semibold">
                  <Link href={`/admin/students/${child.code}`} className="text-brand-700 hover:underline">{child.fullName}</Link>
                </td>
                <td className="py-2.5 pr-3 font-mono text-caption">{child.code}</td>
                <td className="py-2.5 pr-3 text-ink-600">{child.school || "—"}</td>
                <td className="py-2.5 pr-3 text-ink-600">{child.className || "—"}</td>
                <td className="py-2.5 pr-3 tabular-nums">{formatTotals([{ currency: child.currency, amountMinor: child.amountMinor }])}</td>
                <td className="py-2.5 pr-3 capitalize">{child.frequency}</td>
                <td className="py-2.5"><StatusBadge tone={sponsorshipStatusTone[child.status] ?? "draft"}>{sponsorStatusLabels[child.status] ?? child.status}</StatusBadge></td>
              </tr>
            ))}
          </tbody></table></div>
<ListPager params={query} name="children" list={detail.pages.children} />
      <p className="mt-4 text-caption text-ink-500">Child details are limited to what sponsorship staff need; family records stay on the child profile.</p>
    </Panel>
  );
}

function PaymentsTab({ detail, query }: { detail: SponsorDetail; query: Query }) {
  if (detail.payments.length === 0) {
    return <EmptyList icon={HandCoins} title="No payments yet" description="Gifts started by this sponsor, including pending and failed attempts, will be listed here." />;
  }
  return (
    <Panel>
      <div className="overflow-x-auto"><table className="w-full text-left text-[13px] whitespace-nowrap"><thead className="text-[11px] font-bold tracking-wide text-ink-500 uppercase">
            <tr>
              <th className="py-2 pr-3">Reference</th>
              <th className="py-2 pr-3">Child</th>
              <th className="py-2 pr-3">Amount</th>
              <th className="py-2 pr-3">Frequency</th>
              <th className="py-2 pr-3">Method</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Date</th>
              <th className="py-2">Receipt</th>
            </tr>
          </thead><tbody className="divide-y divide-ink-100">
            {detail.pages.payments.items.map((payment) => (
              <tr key={payment.id}>
                <td className="py-2.5 pr-3 font-mono">
                  <Link href={`/admin/donations/${payment.id}`} className="font-semibold text-brand-700 hover:underline">{payment.reference}</Link>
                </td>
                <td className="py-2.5 pr-3">{payment.childName ? `${payment.childName} (${payment.childCode})` : "General"}</td>
                <td className="py-2.5 pr-3 tabular-nums">{formatTotals([{ currency: payment.currency, amountMinor: payment.amountMinor }])}</td>
                <td className="py-2.5 pr-3 capitalize">{payment.frequency}</td>
                <td className="py-2.5 pr-3">{payment.method}</td>
                <td className="py-2.5 pr-3"><StatusBadge tone={(payment.status as BadgeTone) ?? "draft"}>{payment.status}</StatusBadge></td>
                <td className="py-2.5 pr-3 text-ink-600">{longDate(payment.createdAt)}</td>
                <td className="py-2.5 text-ink-600">{payment.receiptNumber ?? "—"}</td>
              </tr>
            ))}
          </tbody></table></div>
<ListPager params={query} name="payments" list={detail.pages.payments} />
    </Panel>
  );
}

function LettersTab({ detail, query }: { detail: SponsorDetail; query: Query }) {
  if (detail.letters.length === 0) {
    return <EmptyList icon={Mail} title="No letters yet" description="Letters this sponsor writes to their children in the sponsor portal appear here for delivery." />;
  }
  return (
    <div>
    <ul className="space-y-3">
      {detail.pages.letters.items.map((letter) => (
        <li key={letter.id} className="rounded-xl border border-ink-100 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/letters/${letter.id}`} className="font-semibold text-brand-700 hover:underline">{letter.subject}</Link>
            <StatusBadge tone={(letter.status === "delivered" ? "delivered" : letter.status === "read" ? "read" : "new") as BadgeTone}>{letter.status}</StatusBadge>
            <span className="text-caption text-ink-500">To {letter.childName} ({letter.childCode}) · {longDate(letter.createdAt)}</span>
          </div>
          <p className="mt-1 line-clamp-2 text-body text-ink-600">{letter.body}</p>
        </li>
      ))}
    </ul>
<ListPager params={query} name="letters" list={detail.pages.letters} />
    </div>
  );
}

function ActivityTab({ detail, query }: { detail: SponsorDetail; query: Query }) {
  if (detail.activity.length === 0) {
    return <EmptyList icon={Clock} title="No activity yet" description="Profile changes, invitations, sponsorship agreements and payment events are recorded here." />;
  }
  return (
    <Panel>
      <ul className="divide-y divide-ink-100">
        {detail.pages.activity.items.map((item) => (
          <li key={item.id} className="flex flex-col gap-0.5 py-3">
            <span className="text-body font-semibold text-ink-900">{item.title}</span>
            <span className="text-caption text-ink-500">{item.detail} · {longDate(item.createdAt)}</span>
          </li>
        ))}
      </ul>
<ListPager params={query} name="activity" list={detail.pages.activity} />
    </Panel>
  );
}

function Detail({ label, value, icon: Icon }: { label: string; value: string | null | undefined; icon?: typeof Mail }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-caption text-ink-500">
        {Icon && <Icon className="size-3.5" aria-hidden />} {label}
      </dt>
      <dd className="mt-0.5 font-semibold text-ink-900">{value || "—"}</dd>
    </div>
  );
}
