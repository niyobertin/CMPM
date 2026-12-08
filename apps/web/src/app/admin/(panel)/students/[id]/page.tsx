import { Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getStudent } from "@/cms/sponsorship-store";
import { siteConfig } from "@/config/site";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { longDate, methodLabels } from "../../giving-labels";
import { addUpdateAction, deleteStudentAction, saveStudentAction } from "../actions";
import { StudentForm } from "../student-form";
import { LinkBox } from "./link-box";
import { PhotoUpload } from "./photo-upload";
import { UpdateForm } from "./update-form";

export const metadata = { title: "Child profile" };

/** Public site address: the real domain in production, this server in development. */
const siteBase = process.env.NODE_ENV === "production" ? siteConfig.url : "http://localhost:3000";

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const user = await requirePermission("sponsorship:read");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const s = await getStudent(id);
  const canWrite = can(user.role, "sponsorship:write");
  const percent = s.goalMinor > 0 ? Math.min(100, Math.round((s.funding.received / s.goalMinor) * 100)) : 0;

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/admin/students" className="hover:underline">← Children</Link>}
        title={s.fullName}
        description={created ? "Profile created. Add a photo, confirm consent, then publish to get a shareable link." : `${formatMoney(s.funding.received, "RWF")} of ${formatMoney(s.goalMinor, "RWF")} received (${percent}%) from ${s.funding.donations} gifts.`}
        actions={canWrite && (
          <form><ConfirmButton message={`Delete ${s.fullName}'s profile? This cannot be undone.`} formAction={deleteStudentAction.bind(null, s.id)} className="text-danger"><Trash2 className="size-4" aria-hidden /> Delete</ConfirmButton></form>
        )}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <StudentForm student={s} action={saveStudentAction.bind(null, s.id)} readOnly={!canWrite} />
          <Panel title="Contributions for this child">
            {s.contributions.length === 0 ? <p className="text-sm text-ink-500">No gifts yet.</p> : (
              <ul className="divide-y divide-ink-100 text-sm">
                {s.contributions.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <Link href={`/admin/donations/${d.id}`} className="font-mono text-brand-700 hover:underline">{d.reference}</Link>
                    <span>{d.anonymous ? "Anonymous" : d.donor.organization ?? d.donor.name}</span>
                    <span className="text-ink-500">{methodLabels[d.method]} · {longDate(d.createdAt)}</span>
                    <span className="font-semibold tabular-nums">{formatMoney(d.amountMinor, d.currency)}</span>
                    <StatusBadge tone={d.status}>{d.status}</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <aside className="space-y-6">
          <Panel title="Photo">{canWrite ? <PhotoUpload id={s.id} code={s.code} photoUrl={s.photoUrl} name={s.fullName} /> : null}</Panel>
          <Panel title="Public link">
            {s.published && s.consent ? <LinkBox url={`${siteBase}/en/sponsor/child/${s.code}`} name={s.fullName} /> : <p className="text-sm text-ink-500">Record guardian consent and publish the profile to get a shareable link.</p>}
          </Panel>
          <Panel title="Updates for sponsors">
            {canWrite && <UpdateForm action={addUpdateAction.bind(null, s.id, s.code)} />}
            <ul className="mt-4 space-y-3 text-sm">
              {s.updates.map((u) => <li key={u.id}><p className="font-semibold">{u.title}</p><p className="text-ink-600">{u.body}</p><p className="text-xs text-ink-400">{longDate(u.createdAt)}</p></li>)}
            </ul>
          </Panel>
        </aside>
      </div>
    </>
  );
}
