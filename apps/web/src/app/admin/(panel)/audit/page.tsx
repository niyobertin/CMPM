import type { Metadata } from "next";
import { requirePermission } from "@/auth/guard";
import { listAudit } from "@/cms/inbox-store";
import { PageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Audit log" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Kigali" });

export default async function AuditPage() {
  await requirePermission("audit:read");
  const events = await listAudit(300);
  return (
    <>
      <PageHeader title="Audit log" description="The latest 300 sign-ins and changes, newest first (Kigali time)." />
      <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-50 text-xs text-ink-500 uppercase">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Who</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {events.map((event) => (
              <tr key={event.id}>
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-500">{timeFormat.format(new Date(event.createdAt))}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{event.userName ?? "—"}</td>
                <td className="px-4 py-2.5 whitespace-nowrap"><code className="rounded bg-ink-100 px-1.5 py-0.5 text-xs">{event.action}</code></td>
                <td className="px-4 py-2.5">{event.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
