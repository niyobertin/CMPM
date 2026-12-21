"use client";

import { Archive, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { visualsFor } from "@/components/admin/notification-visuals";
import { runWithToast } from "@/components/ui/run-with-toast";
import { cn } from "@/lib/cn";
import { categoryLabels } from "@cmp/shared/notifications";
import { timeAgo, type NotificationItem } from "@/lib/notification-types";
import { bulkNotificationsAction } from "./actions";

type Action = "read" | "unread" | "archive";
const doneMessage: Record<Action, string> = { read: "Marked as read", unread: "Marked as unread", archive: "Archived" };

/** The list with tick boxes and bulk actions. One row's buttons and the toolbar use the same action. */
export function NotificationTable({ items, audience }: { items: NotificationItem[]; audience: Record<string, string> }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const all = items.length > 0 && selected.length === items.length;
  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  const run = (ids: string[], action: Action) => startTransition(async () => {
    await runWithToast(() => bulkNotificationsAction(ids, action), doneMessage[action]);
    setSelected([]);
  });

  return (
    <div className={cn("overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs", pending && "opacity-70")} aria-busy={pending}>
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 bg-brand-50 px-3 py-2 text-caption" role="toolbar" aria-label="Bulk actions">
          <span className="font-semibold">{selected.length} selected</span>
          <ToolbarButton onClick={() => run(selected, "read")}>Mark read</ToolbarButton>
          <ToolbarButton onClick={() => run(selected, "unread")}>Mark unread</ToolbarButton>
          <ToolbarButton onClick={() => run(selected, "archive")}>Archive</ToolbarButton>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-caption">
          <thead className="border-b border-ink-100 bg-ink-50/60 text-ink-600">
            <tr>
              <th scope="col" className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSelected(all ? [] : items.map((i) => i.id))} className="size-4 accent-brand-700" /></th>
              <th scope="col" className="w-full py-2 font-semibold">Notification</th>
              <th scope="col" className="px-3 py-2 font-semibold">Type</th>
              <th scope="col" className="hidden px-3 py-2 font-semibold 2xl:table-cell">Recipient</th>
              <th scope="col" className="px-3 py-2 font-semibold">Time</th>
              <th scope="col" className="w-24 px-3 py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {items.map((item) => <Row key={item.id} item={item} checked={selected.includes(item.id)} onToggle={() => toggle(item.id)} run={run} audience={audience[item.kind] ?? "You"} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ item, checked, onToggle, run, audience }: { item: NotificationItem; checked: boolean; onToggle: () => void; run: (ids: string[], action: Action) => void; audience: string }) {
  const { Icon, tone } = visualsFor(item);
  const title = <span className={cn("block truncate text-body", item.read ? "text-ink-700" : "font-semibold text-ink-900")}>{item.title}</span>;
  return (
    <tr className={cn("hover:bg-ink-50/60", !item.read && "bg-brand-50/40")}>
      <td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${item.title}`} checked={checked} onChange={onToggle} className="size-4 accent-brand-700" /></td>
      <td className="max-w-0 py-2">
        <div className="flex items-center gap-3">
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tone)}><Icon className="size-4" aria-hidden /></span>
          <div className="min-w-0">
            {item.link.startsWith("/admin") ? <Link href={item.link} onClick={() => run([item.id], "read")} className="hover:underline">{title}</Link> : title}
            {item.body && <span className="block truncate text-ink-500">{item.body}</span>}
          </div>
        </div>
      </td>
      <td className="px-3 py-2"><span className="inline-flex rounded-full bg-ink-100 px-2 py-0.5 font-semibold text-ink-700">{categoryLabels[item.category as keyof typeof categoryLabels] ?? item.category}</span></td>
      <td className="hidden px-3 py-2 text-ink-600 2xl:table-cell">{audience}</td>
      <td className="px-3 py-2 whitespace-nowrap text-ink-600">{timeAgo(item.createdAt)}{!item.read && <span className="ml-2 inline-block size-2 rounded-full bg-brand-600 align-middle" aria-label="Unread" />}</td>
      <td className="px-3 py-2">
        <div className="flex justify-end gap-1">
          <IconAction label={item.read ? "Mark unread" : "Mark read"} onClick={() => run([item.id], item.read ? "unread" : "read")}>{item.read ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</IconAction>
          <IconAction label="Archive" onClick={() => run([item.id], "archive")}><Archive className="size-4" /></IconAction>
        </div>
      </td>
    </tr>
  );
}

function ToolbarButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className="h-8 rounded-lg border border-ink-200 bg-white px-3 font-semibold text-ink-800 hover:bg-ink-50">{children}</button>;
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900">{children}</button>;
}
