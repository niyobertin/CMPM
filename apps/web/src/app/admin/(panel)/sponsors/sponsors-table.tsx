import { HeartHandshake } from "lucide-react";
import { EmptyRow } from "@/components/admin/empty-list";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatusBadge } from "@/components/admin/status-badge";
import type { SponsorAccountRow } from "@/cms/sponsors-store";
import { formatGiftUsd, usdMinor } from "../donations/format";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" });
const day = (value: string | null) => (value ? dateFormat.format(new Date(value)) : "—");
const given = (row: SponsorAccountRow) => {
  const cents = row.given.reduce((total, g) => total + usdMinor(g.amountMinor, g.currency), 0);
  return cents > 0 ? formatGiftUsd(cents, "USD") : "—";
};

type SponsorsTableProps = { sponsors: SponsorAccountRow[]; offset?: number; filtered?: boolean };

export function SponsorsTable({ sponsors, offset = 0, filtered }: SponsorsTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
      <table className="w-full text-left text-body whitespace-nowrap">
        <thead className="bg-ink-50 text-caption text-ink-500 uppercase">
          <tr>
            <NumberHeader />
            <th className="px-4 py-3">Sponsor</th>
            <th className="px-4 py-3">Account</th>
            <th className="px-4 py-3">Children</th>
            <th className="px-4 py-3">Given (confirmed)</th>
            <th className="px-4 py-3">Last gift</th>
            <th className="px-4 py-3">Last sign-in</th>
            <th className="px-4 py-3">Joined</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {sponsors.map((sponsor, i) => (
            <tr key={sponsor.id}>
              <RowNumber n={offset + i + 1} />
              <td className="px-4 py-3">
                <span className="block font-semibold">{sponsor.name}</span>
                <span className="block text-caption text-ink-500">{sponsor.email} · {sponsor.locale.toUpperCase()}</span>
              </td>
              <td className="px-4 py-3">
                <span className="flex gap-1">
                  <StatusBadge tone={sponsor.verified ? "active" : "pending"}>{sponsor.verified ? "Confirmed" : "Email not confirmed"}</StatusBadge>
                  {sponsor.google && <StatusBadge tone="approved">Google</StatusBadge>}
                </span>
              </td>
              <td className="px-4 py-3 tabular-nums">{sponsor.children}</td>
              <td className="px-4 py-3 tabular-nums">{given(sponsor)}<span className="block text-caption text-ink-500">{sponsor.gifts} {sponsor.gifts === 1 ? "gift" : "gifts"}</span></td>
              <td className="px-4 py-3">{day(sponsor.lastGiftAt)}</td>
              <td className="px-4 py-3">{day(sponsor.lastLoginAt)}</td>
              <td className="px-4 py-3">{day(sponsor.createdAt)}</td>
            </tr>
          ))}
          {sponsors.length === 0 && <EmptyRow colSpan={8} icon={HeartHandshake} title="No sponsor accounts yet" description="People who sign up on the sponsor portal will be listed here." filtered={filtered} clearHref="/admin/sponsors" />}
        </tbody>
      </table>
    </div>
  );
}
