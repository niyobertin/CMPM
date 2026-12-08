import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { listSmsContacts } from "@/cms/sms-store";
import { inputClass } from "@/components/admin/controls";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { SubmitButton } from "@/components/admin/submit-button";
import { buttonStyles } from "@/components/ui/button";
import { setOptOutAction } from "../actions";

export const metadata: Metadata = { title: "SMS contacts" };

export default async function SmsContactsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("sms:send");
  const { q } = await searchParams;
  const contacts = await listSmsContacts(q);
  return (
    <>
      <PageHeader eyebrow={<Link href="/admin/sms" className="hover:underline">← Bulk SMS</Link>} title="SMS contacts" description="Opted-out contacts never receive campaign messages." />
      <form className="mb-4 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or number" aria-label="Search contacts" className={inputClass} />
        <button className={buttonStyles({ size: "sm" })}>Search</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50 text-xs font-bold text-ink-700 uppercase"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Number</th><th className="px-4 py-3">Language</th><th className="px-4 py-3">Status</th><th /></tr></thead>
          <tbody className="divide-y divide-ink-100">
            {contacts.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5">{c.name || "—"}</td>
                <td className="px-4 py-2.5 font-mono">+{c.phone}</td>
                <td className="px-4 py-2.5 uppercase">{c.locale}</td>
                <td className="px-4 py-2.5"><StatusBadge tone={c.optedOut ? "inactive" : "active"}>{c.optedOut ? "Opted out" : "Subscribed"}</StatusBadge></td>
                <td className="px-4 py-2.5 text-right"><form action={setOptOutAction.bind(null, c.id, !c.optedOut)}><SubmitButton variant="ghost">{c.optedOut ? "Resubscribe" : "Opt out"}</SubmitButton></form></td>
              </tr>
            ))}
            {contacts.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-500">No contacts found.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
