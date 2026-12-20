"use client";

import { Archive, Columns3, Eye, HeartHandshake, Mail, Power } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EmptyRow } from "@/components/admin/empty-list";
import { StatusBadge, type BadgeTone } from "@/components/admin/status-badge";
import { buttonStyles } from "@/components/ui/button";
import type { SponsorRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { archiveSponsorAction, inviteSponsorAction, setSponsorActiveAction } from "./actions";
import { accountTypeLabels, formatTotals, initials, shortDate, sponsorStatusLabels } from "./format";

const statusTone: Record<string, BadgeTone> = {
  active: "active",
  pending: "pending",
  inactive: "inactive",
  archived: "archived",
};

const optionalColumns = ["account", "children", "monthly", "given", "lastGift", "joined", "lastSignIn"] as const;
type OptionalColumn = (typeof optionalColumns)[number];

const columnLabels: Record<OptionalColumn, string> = {
  account: "Type",
  children: "Children",
  monthly: "Monthly pledge",
  given: "Total paid",
  lastGift: "Last gift",
  joined: "Sponsor since",
  lastSignIn: "Last sign-in",
};

type Props = {
  sponsors: SponsorRow[];
  offset: number;
  canWrite: boolean;
  filtered: boolean;
};

/** Compact (13px) sponsor table with column visibility, pending-payment hints and permission-aware actions. */
export function SponsorsTable({ sponsors, offset, canWrite, filtered }: Props) {
  const [hidden, setHidden] = useState<Set<OptionalColumn>>(new Set());
  const visible = (column: OptionalColumn) => !hidden.has(column);
  const toggle = (column: OptionalColumn) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(column)) next.delete(column);
      else next.add(column);
      return next;
    });
  const columns = optionalColumns.filter(visible);
  const colSpan = 5 + columns.length + (canWrite ? 1 : 0);

  return (
    <div className="rounded-xl border border-ink-100 bg-white shadow-xs">
      <div className="flex justify-end border-b border-ink-100 px-3 py-2">
        <details className="relative">
          <summary className={cn(buttonStyles({ variant: "outline", size: "sm", className: "h-8 cursor-pointer list-none px-3 text-caption" }))}>
            <Columns3 className="size-3.5" aria-hidden /> Columns
          </summary>
          <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-ink-100 bg-white p-2 shadow-card-hover">
            {optionalColumns.map((column) => (
              <label key={column} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-body hover:bg-ink-50">
                <input type="checkbox" checked={visible(column)} onChange={() => toggle(column)} className="size-4 accent-brand-600" />
                {columnLabels[column]}
              </label>
            ))}
          </div>
        </details>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px] whitespace-nowrap">
          <thead className="bg-ink-50 text-[11px] font-bold tracking-wide text-ink-600 uppercase">
            <tr>
              <th className="w-10 px-3 py-2.5" scope="col"><span aria-hidden>#</span><span className="sr-only">Number</span></th>
              <th className="px-3 py-2.5">Sponsor</th>
              {visible("account") && <th className="px-3 py-2.5">Type</th>}
              <th className="px-3 py-2.5">Status</th>
              {visible("children") && <th className="px-3 py-2.5">Children</th>}
              {visible("monthly") && <th className="px-3 py-2.5">Monthly pledge</th>}
              {visible("given") && <th className="px-3 py-2.5">Total paid</th>}
              {visible("lastGift") && <th className="px-3 py-2.5">Last gift</th>}
              {visible("joined") && <th className="px-3 py-2.5">Sponsor since</th>}
              {visible("lastSignIn") && <th className="px-3 py-2.5">Last sign-in</th>}
              <th className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {sponsors.map((sponsor, index) => (
              <tr key={sponsor.id} className="hover:bg-ink-50/60">
                <td className="px-3 py-2.5 text-[11px] font-semibold text-ink-400 tabular-nums">{offset + index + 1}</td>
                <td className="px-3 py-2.5">
                  <Link href={`/admin/sponsors/${sponsor.id}`} className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                      {initials(sponsor.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block max-w-56 truncate font-semibold text-ink-900 hover:text-brand-700">{sponsor.name}</span>
                      <span className="block max-w-56 truncate text-[11px] text-ink-500">
                        {sponsor.email ?? "No email"}
                        {sponsor.organization ? ` · ${sponsor.organization}` : ""}
                      </span>
                    </span>
                  </Link>
                </td>
                {visible("account") && (
                  <td className="px-3 py-2.5">
                    <StatusBadge tone={sponsor.accountType === "registered" ? "approved" : "draft"}>
                      {accountTypeLabels[sponsor.accountType]}
                    </StatusBadge>
                  </td>
                )}
                <td className="px-3 py-2.5">
                  <StatusBadge tone={statusTone[sponsor.status] ?? "draft"}>{sponsorStatusLabels[sponsor.status] ?? sponsor.status}</StatusBadge>
                  {sponsor.pendingAttempts > 0 && (
                    <span className="mt-1 block text-[11px] font-semibold text-accent-700">{sponsor.pendingAttempts} pending attempt{sponsor.pendingAttempts === 1 ? "" : "s"}</span>
                  )}
                </td>
                {visible("children") && (
                  <td className="px-3 py-2.5 tabular-nums">
                    {sponsor.activeChildren}
                    {sponsor.children !== sponsor.activeChildren && <span className="text-ink-400"> / {sponsor.children}</span>}
                  </td>
                )}
                {visible("monthly") && <td className="px-3 py-2.5 tabular-nums">{formatTotals(sponsor.monthlyPledges)}</td>}
                {visible("given") && (
                  <td className="px-3 py-2.5 tabular-nums">
                    {formatTotals(sponsor.given)}
                    {sponsor.gifts > 0 && <span className="block text-[11px] text-ink-500">{sponsor.gifts} {sponsor.gifts === 1 ? "gift" : "gifts"}</span>}
                  </td>
                )}
                {visible("lastGift") && <td className="px-3 py-2.5 text-ink-600">{shortDate(sponsor.lastGiftAt)}</td>}
                {visible("joined") && <td className="px-3 py-2.5 text-ink-600">{shortDate(sponsor.createdAt)}</td>}
                {visible("lastSignIn") && <td className="px-3 py-2.5 text-ink-600">{sponsor.lastLoginAt ? shortDate(sponsor.lastLoginAt) : "Never"}</td>}
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/admin/sponsors/${sponsor.id}`} className={buttonStyles({ variant: "ghost", size: "sm", className: "h-8 px-2 text-caption" })} aria-label={`View ${sponsor.name}`}>
                      <Eye className="size-3.5" aria-hidden /> View
                    </Link>
                    {canWrite && sponsor.email && sponsor.status !== "archived" && (
                      <ActionButton action={inviteSponsorAction.bind(null, sponsor.id)} success={`Invitation sent to ${sponsor.email}.`} variant="ghost" className="h-8 px-2 text-caption" label={`Invite ${sponsor.name} to the sponsor portal`}>
                        <Mail className="size-3.5" aria-hidden /> Invite
                      </ActionButton>
                    )}
                    {canWrite && sponsor.status !== "archived" && sponsor.accountType === "registered" && (
                      <ActionButton
                        action={setSponsorActiveAction.bind(null, sponsor.id, !sponsor.accountActive)}
                        success={sponsor.accountActive ? "Portal access deactivated." : "Portal access activated."}
                        variant="ghost"
                        className="h-8 px-2 text-caption"
                        label={sponsor.accountActive ? `Deactivate ${sponsor.name}` : `Activate ${sponsor.name}`}
                      >
                        <Power className="size-3.5" aria-hidden /> {sponsor.accountActive ? "Deactivate" : "Activate"}
                      </ActionButton>
                    )}
                    {canWrite && sponsor.status !== "archived" && sponsor.accountType === "guest" && (
                      <form>
                        <ConfirmButton
                          message={`Archive ${sponsor.name}? Their history, gifts and letters are kept, and they can be restored later.`}
                          title="Archive sponsor"
                          confirmLabel="Archive"
                          pendingLabel="Archiving…"
                          successMessage="Sponsor archived."
                          formAction={archiveSponsorAction.bind(null, sponsor.id)}
                          className="h-8 px-2 text-caption text-danger hover:bg-danger/10"
                        >
                          <Archive className="size-3.5" aria-hidden /> Archive
                        </ConfirmButton>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {sponsors.length === 0 && (
              <EmptyRow colSpan={colSpan} icon={HeartHandshake} title="No sponsors yet" description="Guest sponsors who give to a child and registered portal accounts will both appear here." filtered={filtered} clearHref="/admin/sponsors" />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
