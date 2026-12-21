import { HandCoins, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ActionState } from "@/app/admin/action-state";
import { AdminTrail } from "@/components/admin/admin-trail";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { buttonStyles } from "@/components/ui/button";
import { GoBackButton } from "@/components/ui/go-back-button";
import type { StudentDetail } from "@/lib/api-types";
import { Avatar, genderText, SponsorshipBadge } from "../child-columns";
import { ageOf } from "../student-age";
import { PhotoUpload } from "./photo-upload";
import { EditStudentButton } from "./record-modals";

type Props = { s: StudentDetail; canWrite: boolean; save: (state: ActionState, form: FormData) => Promise<ActionState>; remove: () => Promise<void> };

/** Photo, name, the facts that identify the child, status chips and the main actions: one compact block. */
export function ChildHeader({ s, canWrite, save, remove }: Props) {
  const age = ageOf(s);
  const facts = [genderText[s.gender], age === null ? null : `${age} years`, s.className, s.school].filter(Boolean).join(" · ");
  return (
    <header className="mb-3">
      <AdminTrail current={s.fullName} />
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-ink-200 bg-white p-4">
        <Avatar name={s.fullName} photoUrl={s.photoUrl} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="text-heading leading-tight font-extrabold text-ink-900">{s.fullName}</h1>
          <p className="text-body text-ink-600">{facts || "No details recorded yet"}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-caption">
            <SponsorshipBadge status={s.funding.status} />
            <span className={`rounded-full px-2 py-0.5 font-semibold ${s.published ? "bg-success/10 text-success" : "bg-ink-100 text-ink-600"}`}>{s.published ? "Public" : "Hidden"}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GoBackButton label="Back to Children" fallbackHref="/admin/students" variant="outline" size="sm" />
          {canWrite && <EditStudentButton student={s} action={save} />}
          {canWrite && <PhotoUpload id={s.id} code={s.code} photoUrl={s.photoUrl} name={s.fullName} buttonOnly />}
          <Link href="?tab=sponsorship" replace scroll={false} className={buttonStyles({ variant: "outline", size: "sm" })}><HandCoins className="size-4" aria-hidden /> Manage sponsorship</Link>
          {canWrite && (
            <form>
              <ConfirmButton message={`Delete ${s.fullName}'s profile? This cannot be undone.`} formAction={remove} className="text-danger"><Trash2 className="size-4" aria-hidden /> Delete</ConfirmButton>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}

