import { Download, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { formatMoney, usdCentsOf } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getStudent, getStudentRecords } from "@/cms/sponsorship-store";
import { siteConfig } from "@/config/site";
import type { StudentDetail, StudentRecords } from "@/lib/api-types";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { ageOf, birthDateText } from "../student-age";
import { longDate, methodLabels, shortDate } from "../../giving-labels";
import { VisibilityToggle } from "../visibility-toggle";
import { addProgressAction, addUpdateAction, allocateAction, deleteRecordAction, deleteStudentAction, saveStudentAction, uploadDocumentAction } from "../actions";
import { LinkBox } from "@/components/admin/link-box";
import { PhotoUpload } from "./photo-upload";
import { AllocateButton, DocumentButton, EditStudentButton, ProgressButton, UpdateButton } from "./record-modals";

export const metadata = { title: "Child profile" };

/** Public site address: the real domain in production, this server in development. */
const siteBase = process.env.NODE_ENV === "production" ? siteConfig.url : "http://localhost:3000";
const usd = (amount: number) => formatMoney(amount, "USD");

/** A gift in US dollars, whatever it was paid in (sponsorship is tracked in USD). */
function Amount({ amountMinor, currency }: { amountMinor: number; currency: string }) {
  return <span className="font-semibold tabular-nums">{usd(usdCentsOf(amountMinor, currency))}</span>;
}

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const user = await requirePermission("sponsorship:read");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const [s, records] = await Promise.all([getStudent(id), getStudentRecords(id)]);
  const canWrite = can(user.role, "sponsorship:write");
  const canFund = can(user.role, "donations:write");

  return (
    <>
      <PageHeader
        title={s.fullName}
        description={created ? "Profile created. Add a photo; the child is shown on the public site unless you switch them to Hidden." : [s.school, s.className, s.location].filter(Boolean).join(" · ")}
        actions={canWrite && (
          <>
          <VisibilityToggle id={s.id} code={s.code} published={s.published} canWrite />
          <form><ConfirmButton message={`Delete ${s.fullName}'s profile? This cannot be undone.`} formAction={deleteStudentAction.bind(null, s.id)} className="text-danger"><Trash2 className="size-4" aria-hidden /> Delete</ConfirmButton></form>
          </>
        )}
      />
      <div className="mb-6 flex flex-wrap gap-2">
        {canWrite && <EditStudentButton student={s} action={saveStudentAction.bind(null, s.id)} />}
        {canFund && <AllocateButton action={allocateAction.bind(null, s.id, s.code)} availableRwf={records.fundAvailableRwf} />}
        {canWrite && <ProgressButton action={addProgressAction.bind(null, s.id, s.code)} />}
        {canWrite && <DocumentButton action={uploadDocumentAction.bind(null, s.id)} />}
        {canWrite && <UpdateButton action={addUpdateAction.bind(null, s.id, s.code)} />}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <FundingPanel s={s} records={records} />
          <ProgressPanel s={s} records={records} canWrite={canWrite} />
          <DocumentsPanel s={s} records={records} canWrite={canWrite} />
          <Panel title="All details" description="Everything recorded about this child. Family details are staff only; the favourites and dream are shown on the public page.">
            <DetailGroups s={s} />
          </Panel>
          <Panel title="Background">
            <p className="whitespace-pre-line text-body text-ink-700">{s.background || "—"}</p>
            <p className="mt-3 text-caption text-ink-500">Consent: {s.consent ? "recorded" : "not recorded"} · {s.published ? "Public" : "Not public"}</p>
          </Panel>
        </div>
        <aside className="space-y-6">
          <Panel title="Photo">{canWrite ? <PhotoUpload id={s.id} code={s.code} photoUrl={s.photoUrl} name={s.fullName} /> : null}</Panel>
          <Panel title="Public link">
            {s.published && s.consent ? <LinkBox url={`${siteBase}/en/sponsor/child/${s.code}`} message={`Help sponsor ${s.fullName}:`} subject={`Sponsor ${s.fullName}`} /> : <p className="text-body text-ink-500">Record guardian consent and publish the profile (Edit profile) to get a shareable link.</p>}
          </Panel>
          <Panel title="Updates for sponsors">
            {s.updates.length === 0 && <p className="text-body text-ink-500">No updates yet.</p>}
            <ul className="space-y-3 text-body">{s.updates.map((u) => <li key={u.id}><p className="font-semibold">{u.title}</p><p className="text-ink-600">{u.body}</p><p className="text-caption text-ink-400">{longDate(u.createdAt)}</p></li>)}</ul>
          </Panel>
        </aside>
      </div>
    </>
  );
}

/** Every field on the child's profile, grouped, with "—" where nothing was recorded. */
function DetailGroups({ s }: { s: StudentDetail }) {
  const age = ageOf(s);
  const groups: { title: string; items: [string, string | number | null | undefined][] }[] = [
    { title: "Child", items: [
      ["Full name", s.fullName],
      ["Code", s.code],
      ["Date of birth", s.dateOfBirth ? birthDateText(s.dateOfBirth) : s.birthYear ? String(s.birthYear) : ""],
      ["Age", age === null ? "" : `${age} years`],
      ["Gender", s.gender === "F" ? "Female" : s.gender === "M" ? "Male" : ""],
      ["Location", s.location],
    ] },
    { title: "School", items: [["School", s.school], ["School grade", s.className]] },
    { title: "Family (staff only)", items: [
      ["Father", s.fatherName],
      ["Mother", s.motherName],
      ["Siblings", s.siblings],
      ["Family information", s.familyInfo],
    ] },
    { title: "About the child (public)", items: [
      ["Favorite subject", s.favoriteSubject],
      ["Favorite colour", s.favoriteColour],
      ["Favorite food", s.favoriteFood],
      ["Favorite game", s.favoriteGame],
      ["Dream", s.dream],
    ] },
    { title: "Sponsorship", items: [
      ["Monthly amount", usd(s.goalMinor)],
      ["Guardian consent", s.consent ? "Recorded" : "Not recorded"],
      ["Public page", s.published ? "Published" : "Not published"],
      ["Added", longDate(s.createdAt)],
    ] },
  ];
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.title}>
          <h3 className="mb-2 text-caption font-bold tracking-wide text-ink-500 uppercase">{group.title}</h3>
          <dl className="grid gap-x-6 gap-y-3 text-body sm:grid-cols-2">
            {group.items.map(([label, value]) => (
              <div key={label} className={label === "Family information" ? "sm:col-span-2" : undefined}>
                <dt className="text-caption text-ink-500">{label}</dt>
                <dd className="font-semibold whitespace-pre-line">{value === null || value === undefined || value === "" ? "—" : value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

function FundingPanel({ s, records }: { s: StudentDetail; records: StudentRecords }) {
  return (
    <Panel title="Funding" description={`${usd(s.goalMinor)} per month · ${usd(s.funding.received)} received`}>
      <h3 className="mb-1 text-body font-bold">Gifts and allocations</h3>
      <ul className="divide-y divide-ink-100 text-body">
        {s.contributions.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <Link href={`/admin/donations/${d.id}`} className="font-mono text-brand-700 hover:underline">{d.reference}</Link>
            <span>{d.anonymous ? "Anonymous" : d.donor.organization ?? d.donor.name}</span>
            <span className="text-ink-500">{methodLabels[d.method]} · {shortDate(d.createdAt)}</span>
            <span className="font-semibold tabular-nums"><Amount amountMinor={d.amountMinor} currency={d.currency} /></span>
            <StatusBadge tone={d.status}>{d.status}</StatusBadge>
          </li>
        ))}
        {records.allocations.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="rounded bg-sky-100 px-1.5 text-caption font-semibold">From fund</span>
            <span className="flex-1">{a.note}</span>
            <span className="text-ink-500">{shortDate(a.createdAt)}</span>
            <span className="font-semibold tabular-nums"><Amount amountMinor={a.amountMinor} currency="RWF" /></span>
          </li>
        ))}
        {s.contributions.length + records.allocations.length === 0 && <li className="py-2 text-ink-500">Nothing yet.</li>}
      </ul>
    </Panel>
  );
}

function ProgressPanel({ s, records, canWrite }: { s: StudentDetail; records: StudentRecords; canWrite: boolean }) {
  return (
    <Panel title="School progress">
      {records.progress.length === 0 ? <p className="text-body text-ink-500">No reports yet.</p> : (
        <table className="w-full text-left text-body">
          <thead className="text-caption text-ink-500 uppercase"><tr><th className="py-1">Term</th><th>Average</th><th>Position</th><th>Attendance</th><th>Comment</th><th /></tr></thead>
          <tbody className="divide-y divide-ink-100">
            {records.progress.map((p) => (
              <tr key={p.id}>
                <td className="py-2 font-semibold">{p.term}</td><td>{p.average ? `${Number(p.average)}%` : "—"}</td><td>{p.position || "—"}</td><td>{p.attendance || "—"}</td><td className="text-ink-600">{p.comment}</td>
                <td>{canWrite && <form><ConfirmButton message="Delete this report?" formAction={deleteRecordAction.bind(null, s.id, "progress", p.id)} className="text-danger"><Trash2 className="size-4" aria-label="Delete" /></ConfirmButton></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

function DocumentsPanel({ s, records, canWrite }: { s: StudentDetail; records: StudentRecords; canWrite: boolean }) {
  return (
    <Panel title="Private documents" description="Visible to staff only. Downloads are recorded in the audit log.">
      {records.documents.length === 0 ? <p className="text-body text-ink-500">No documents yet.</p> : (
        <ul className="divide-y divide-ink-100 text-body">
          {records.documents.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate"><strong className="capitalize">{d.kind.replace("_", " ")}</strong> · {d.name} <span className="text-ink-400">({Math.ceil(d.size / 1024)} KB)</span></span>
              <span className="flex shrink-0 gap-1">
                <a href={`/admin/students/${s.id}/documents/${d.id}`} className="rounded-lg p-2 text-brand-700 hover:bg-brand-50" aria-label={`Download ${d.name}`}><Download className="size-4" /></a>
                {canWrite && <form><ConfirmButton message="Delete this document?" formAction={deleteRecordAction.bind(null, s.id, "documents", d.id)} className="text-danger"><Trash2 className="size-4" aria-label="Delete" /></ConfirmButton></form>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
