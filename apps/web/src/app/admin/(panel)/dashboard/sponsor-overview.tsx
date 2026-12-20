import { HeartHandshake, UserCheck, UserRound, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { Panel } from "@/components/admin/panel";
import type { SponsorMetrics } from "@/lib/api-types";
import { formatTotals } from "../sponsors/format";

/** Sponsor and sponsorship figures on the dashboard; separate from donation cash totals. */
export function SponsorOverview({ metrics }: { metrics: SponsorMetrics }) {
  const { sponsors, sponsorships, sponsorshipGifts } = metrics;
  const items = [
    { icon: Users, label: "Total sponsors", value: sponsors.total, href: "/admin/sponsors", note: `${sponsors.registered} registered · ${sponsors.guest} guests` },
    { icon: UserCheck, label: "Active sponsors", value: sponsors.active, href: "/admin/sponsors?status=active", note: "With a confirmed gift or live agreement" },
    { icon: HeartHandshake, label: "Active sponsorships", value: sponsorships.active, href: "/admin/sponsorships?status=active", note: `${sponsorships.pending} pending · ${sponsorships.overdue} overdue` },
    { icon: Wallet, label: "Monthly commitments", value: formatTotals(sponsorships.monthlyByCurrency, "—"), href: "/admin/sponsorships", note: `Paid to date ${formatTotals(sponsorshipGifts.byCurrency, "—")}` },
  ];
  return (
    <Panel
      title="Sponsorship overview"
      description="Registered and guest sponsors. Agreed amounts are separate from donation totals and are never added to them."
      actions={<Link href="/admin/sponsorships" className="text-body font-semibold text-brand-700 hover:underline">View sponsorships</Link>}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map(({ icon: Icon, label, value, href, note }) => (
          <Link key={label} href={href} className="flex items-start gap-3 rounded-xl border border-ink-100 bg-ink-50/40 p-4 transition hover:border-brand-200 hover:bg-white">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-caption font-semibold text-ink-600">{label}</span>
              <span className="mt-0.5 block text-title font-extrabold text-ink-900 tabular-nums">{value}</span>
              <span className="mt-0.5 block text-caption text-ink-500">{note}</span>
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-caption text-ink-500">
        <UserRound className="size-3.5" aria-hidden /> Pending gift attempts are excluded from totals; confirmed sponsorship gifts are already counted once in Donations.
      </p>
    </Panel>
  );
}
