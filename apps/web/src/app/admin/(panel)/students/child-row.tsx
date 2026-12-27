"use client";

import { Check, Copy, Eye, EyeOff, HandCoins, Pencil, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RowMenu, type RowMenuItem } from "@/components/admin/row-menu";
import { Modal } from "@/components/ui/modal";
import type { StudentRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { deleteStudentAction, saveStudentAction, setStudentPublicAction } from "./actions";
import { childColumns, type ChildColumn } from "./child-columns";
import { StudentForm } from "./student-form";
import { VisibilityToggle } from "./visibility-toggle";

// Sticky offsets: # (2.5rem) then Photo (3.5rem), so both stay put while the table scrolls sideways.
const stickyLeft: Record<string, string> = { photo: "sticky left-10 z-[2]", name: "sticky left-[112px] z-[2]" };

export const cellClass = "px-2.5 py-2 align-middle";

function Cell({ column, student }: { column: ChildColumn; student: StudentRow }) {
  if (column.render) return <>{column.render(student)}</>;
  const text = column.text?.(student) ?? "";
  if (!text) return <span className="text-ink-300">—</span>;
  return <span title={text} className="line-clamp-2 break-words">{text}</span>;
}

type RowProps = { student: StudentRow; n: number; hidden: string[]; canWrite: boolean };

/** One child in the directory: every recorded field, with view / edit and a menu of secondary actions. */
export function ChildRow({ student: s, n, hidden, canWrite }: RowProps) {
  const [editing, setEditing] = useState(false);
  const href = `/admin/students/${s.code}`;
  return (
    <tr className="group h-[72px] border-t border-ink-100 text-[12px] text-ink-800 hover:bg-ink-50/60">
      <td className="sticky left-0 z-[2] w-10 min-w-10 bg-white px-2.5 text-caption font-semibold text-ink-400 tabular-nums group-hover:bg-[#f8fafc]">{n}</td>
      {childColumns.filter((c) => !hidden.includes(c.id)).map((c) => (
        <td key={c.id} className={cn(cellClass, "bg-white group-hover:bg-[#f8fafc]", c.id !== "photo" && c.id !== "name" && "bg-transparent group-hover:bg-transparent", c.width, stickyLeft[c.id])}><Cell column={c} student={s} /></td>
      ))}
      {!hidden.includes("visibility") && <td className={cn(cellClass, "w-32 min-w-32")}><VisibilityToggle id={s.id} code={s.code} published={s.published} canWrite={canWrite} compact /></td>}
      <td className="sticky right-0 z-[2] w-32 min-w-32 bg-white px-2.5 shadow-[-1px_0_0_#E5E7EB] group-hover:bg-[#f8fafc]">
        <div className="flex items-center justify-end gap-0.5">
          <Link href={href} aria-label={`View ${s.fullName}`} title="View profile" className="grid size-7 place-items-center rounded-md text-ink-600 hover:bg-ink-100"><Eye className="size-4" aria-hidden /></Link>
          {canWrite && <button type="button" aria-label={`Edit ${s.fullName}`} title="Edit" onClick={() => setEditing(true)} className="grid size-7 place-items-center rounded-md text-ink-600 hover:bg-ink-100"><Pencil className="size-4" aria-hidden /></button>}
          {canWrite && (
            <ConfirmButton label={`Delete ${s.fullName}`} message={`Delete ${s.fullName}'s profile? This cannot be undone.`} formAction={deleteStudentAction.bind(null, s.id, s.code)} className="size-7 rounded-md px-0 text-danger">
              <Trash2 className="size-4" aria-hidden />
            </ConfirmButton>
          )}
          <ChildMenu student={s} canWrite={canWrite} onEdit={() => setEditing(true)} />
        </div>
        {canWrite && (
          <Modal open={editing} onClose={() => setEditing(false)} title={`Edit ${s.fullName}`} size="lg" placement="right">
            <StudentForm student={s} action={saveStudentAction.bind(null, s.id)} onDone={() => setEditing(false)} />
          </Modal>
        )}
      </td>
    </tr>
  );
}

function ChildMenu({ student: s, canWrite, onEdit }: { student: StudentRow; canWrite: boolean; onEdit: () => void }) {
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();
  const icon = (Icon: typeof Eye) => <Icon className="size-4" aria-hidden />;
  const items: RowMenuItem[] = [
    { label: "View profile", icon: icon(UserRound), href: `/admin/students/${s.code}` },
    ...(canWrite ? ([
      { label: "Edit child", icon: icon(Pencil), onSelect: onEdit },
      { label: "Manage sponsorship", icon: icon(HandCoins), href: `/admin/students/${s.code}?tab=sponsorship` },
      { label: s.published ? "Hide from website" : "Show on website", icon: icon(s.published ? EyeOff : Eye), onSelect: () => start(async () => { await setStudentPublicAction(s.id, s.code, !s.published); }) },
    ] satisfies RowMenuItem[]) : []),
    ...(s.published && s.consent ? ([{
      label: copied ? "Link copied" : "Copy public link",
      icon: icon(copied ? Check : Copy),
      onSelect: async () => { await navigator.clipboard.writeText(`${window.location.origin}/en/sponsor/child/${s.code}`); setCopied(true); setTimeout(() => setCopied(false), 1500); },
    }] satisfies RowMenuItem[]) : []),
  ];
  return <RowMenu items={items} label={`More actions for ${s.fullName}`} />;
}
