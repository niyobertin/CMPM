import { CreditCard, Download, FileText, HandCoins, Mail, Pencil, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { formatMoney } from "@cmp/shared/donations/config";
import { ActivityTimeline } from "@/components/admin/activity-timeline";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { DetailCard } from "@/components/admin/info-list";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { StudentActivity, StudentDetail, StudentLetter, StudentRecords } from "@/lib/api-types";
import { methodLabels, shortDate } from "../../giving-labels";
import { deleteRecordAction } from "../actions";
import { agreementsOf } from "./sponsorships";

const th = "px-2.5 py-2 text-left text-[11px] font-bold tracking-wide text-ink-600 uppercase";
const td = "px-2.5 py-2 text-[12px] text-ink-700";

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-ink-200 bg-white">
      <table className="w-full min-w-max border-collapse">
        <thead className="bg-[#F8FAFC]"><tr>{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink-100">{children}</tbody>
      </table>
    </div>
  );
}

export function SponsorshipTab({ s, allocate }: { s: StudentDetail; allocate: React.ReactNode }) {
  const agreements = agreementsOf(s.contributions);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body text-ink-600">Sponsors are worked out from confirmed gifts for this child. Pending and failed payments are not counted as received.</p>
        {allocate}
      </div>
      {agreements.length === 0 ? <EmptyState size="sm" icon={HandCoins} title="No sponsors yet" description="When a donor gives for this child, their sponsorship appears here." /> : (
        <Table head={["Sponsor", "Account", "Amount", "Frequency", "Start date", "Last payment", "Next payment", "Payment", "Status", ""]}>
          {agreements.map((a) => (
            <tr key={a.key}>
              <td className={`${td} font-bold text-ink-900`}>{a.sponsor}</td>
              <td className={td}>{a.registered ? "Registered" : "Guest"}</td>
              <td className={`${td} tabular-nums`}>{formatMoney(a.amountMinor, a.currency)}</td>
              <td className={`${td} capitalize`}>{a.frequency === "monthly" ? "Monthly" : "One-time"}</td>
              <td className={td}>{a.start ? shortDate(a.start) : "—"}</td>
              <td className={td}>{a.lastPayment ? shortDate(a.lastPayment) : "—"}</td>
              <td className={td}>{a.nextPayment ? shortDate(a.nextPayment) : "—"}</td>
              <td className={td}><StatusBadge tone={a.paymentStatus}>{a.paymentStatus}</StatusBadge></td>
              <td className={td}>{a.status}</td>
              <td className={td}><Link href={`/admin/donations/${a.donationId}`} className="font-semibold text-brand-700 hover:underline">View</Link></td>
            </tr>
          ))}
        </Table>
      )}
      <Panel title="Gifts and allocations">
        <ul className="divide-y divide-ink-100 text-body">
          {s.contributions.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
              <Link href={`/admin/donations/${d.id}`} className="font-mono text-brand-700 hover:underline">{d.reference}</Link>
              <span>{d.anonymous ? "Anonymous" : (d.donor.organization ?? d.donor.name)}</span>
              <span className="text-ink-500">{methodLabels[d.method]} · {shortDate(d.createdAt)}</span>
              <span className="font-semibold tabular-nums">{formatMoney(d.amountMinor, d.currency)}</span>
              <StatusBadge tone={d.status}>{d.status}</StatusBadge>
            </li>
          ))}
          {s.contributions.length === 0 && <li className="py-2 text-ink-500">Nothing yet.</li>}
        </ul>
      </Panel>
    </div>
  );
}

export function ProgressPanel({ s, records, canWrite, add }: { s: StudentDetail; records: StudentRecords; canWrite: boolean; add: React.ReactNode }) {
  return (
    <DetailCard title="School progress" icon={Pencil} actions={add}>
      {records.progress.length === 0 ? <p className="text-body text-ink-500">No reports yet.</p> : (
        <Table head={["Term", "Average", "Position", "Attendance", "Comment", ""]}>
          {records.progress.map((p) => (
            <tr key={p.id}>
              <td className={`${td} font-semibold`}>{p.term}</td><td className={td}>{p.average ? `${Number(p.average)}%` : "—"}</td><td className={td}>{p.position || "—"}</td><td className={td}>{p.attendance || "—"}</td><td className={td}>{p.comment}</td>
              <td className={td}>{canWrite && <form><ConfirmButton message="Delete this report?" formAction={deleteRecordAction.bind(null, s.id, "progress", p.id)} className="text-danger"><Trash2 className="size-4" aria-label="Delete" /></ConfirmButton></form>}</td>
            </tr>
          ))}
        </Table>
      )}
    </DetailCard>
  );
}

export function DocumentsTab({ s, records, canWrite, upload }: { s: StudentDetail; records: StudentRecords; canWrite: boolean; upload: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body text-ink-600">Private: staff only. Downloads need sign-in and are recorded in the audit log.</p>
        {upload}
      </div>
      {records.documents.length === 0 ? <EmptyState size="sm" icon={FileText} title="No documents yet" description="Report cards and consent forms you upload appear here." /> : (
        <Table head={["Document", "Category", "Type", "Size", "Uploaded", ""]}>
          {records.documents.map((d) => (
            <tr key={d.id}>
              <td className={`${td} font-semibold text-ink-900`}>{d.name}</td>
              <td className={`${td} capitalize`}>{d.kind.replace("_", " ")}</td>
              <td className={td}>{d.contentType.split("/")[1]?.toUpperCase()}</td>
              <td className={td}>{Math.ceil(d.size / 1024)} KB</td>
              <td className={td}>{shortDate(d.createdAt)}</td>
              <td className={td}>
                <span className="flex gap-1">
                  <a href={`/admin/students/${s.id}/documents/${d.id}`} className="rounded-md p-1.5 text-brand-700 hover:bg-brand-50" aria-label={`Download ${d.name}`}><Download className="size-4" /></a>
                  {canWrite && <form><ConfirmButton message="Delete this document?" formAction={deleteRecordAction.bind(null, s.id, "documents", d.id)} className="text-danger"><Trash2 className="size-4" aria-label="Delete" /></ConfirmButton></form>}
                </span>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function LettersTab({ s, letters }: { s: StudentDetail; letters: StudentLetter[] }) {
  if (letters.length === 0) return <EmptyState size="sm" icon={Mail} title="No letters yet" description="Letters from this child's sponsors appear here for review before they are passed on." />;
  return (
    <Table head={["Sender", "Recipient", "Subject", "Date", "Review", "Delivery", ""]}>
      {letters.map((l) => (
        <tr key={l.id}>
          <td className={td}>{l.sponsorName}</td><td className={td}>{s.fullName.split(/\s+/)[0]}</td><td className={`${td} font-semibold text-ink-900`}>{l.subject}</td><td className={td}>{shortDate(l.createdAt)}</td>
          <td className={td}><StatusBadge tone={l.status === "new" ? "new" : "read"}>{l.status === "new" ? "Needs review" : "Reviewed"}</StatusBadge></td>
          <td className={td}><StatusBadge tone={l.status === "delivered" ? "delivered" : "pending"}>{l.status === "delivered" ? "Delivered" : "Not delivered"}</StatusBadge></td>
          <td className={td}><Link href={`/admin/letters/${l.id}`} className="font-semibold text-brand-700 hover:underline">View</Link></td>
        </tr>
      ))}
    </Table>
  );
}

const icons = { profile: UserRound, document: FileText, fund: HandCoins, payment: CreditCard, letter: Mail } as const;

export function ActivityTab({ items }: { items: StudentActivity[] }) {
  if (items.length === 0) return <EmptyState size="sm" icon={UserRound} title="No activity yet" description="Changes, payments and letters for this child are listed here." />;
  return (
    <Panel>
      <ActivityTimeline events={items.map((a) => ({ id: a.id, icon: icons[a.kind], summary: a.summary, at: a.at, by: a.by, tone: a.kind === "payment" ? "success" : "brand" }))} />
    </Panel>
  );
}
