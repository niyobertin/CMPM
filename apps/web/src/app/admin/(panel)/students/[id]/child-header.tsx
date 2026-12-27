import { Eye, Trash2 } from "lucide-react";
import Image from "next/image";
import type { ActionState } from "@/app/admin/action-state";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RowMenu } from "@/components/admin/row-menu";
import { SlashTrail } from "@/components/admin/slash-trail";
import { buttonStyles } from "@/components/ui/button";
import { GoBackButton } from "@/components/ui/go-back-button";
import type { StudentDetail } from "@/lib/api-types";
import { genderText, SponsorshipBadge } from "../child-columns";
import { ageOf } from "../student-age";
import { PhotoUpload } from "./photo-upload";
import { EditStudentButton } from "./record-modals";

type Props = { s: StudentDetail; canWrite: boolean; save: (state: ActionState, form: FormData) => Promise<ActionState>; remove: () => Promise<unknown>; publicUrl: string | null };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

/** Left column: a large photo, sponsorship status and the profile actions. */
export function ProfileCard({ s, canWrite, save, remove, publicUrl }: Props) {
  return (
    <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
      <div className="rounded-lg border border-ink-200 bg-white p-3">
        <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-brand-50">
          {s.photoUrl ? <Image src={s.photoUrl} alt={s.fullName} fill sizes="260px" className="object-cover" priority /> : <span className="absolute inset-0 grid place-items-center text-4xl font-bold text-brand-700">{initials(s.fullName)}</span>}
        </div>
        <div className="mt-3 flex justify-center"><SponsorshipBadge status={s.funding.status} /></div>
        <div className="mt-3 flex flex-col gap-2">
          {canWrite && <EditStudentButton student={s} action={save} />}
          {canWrite && <PhotoUpload id={s.id} code={s.code} photoUrl={s.photoUrl} name={s.fullName} buttonOnly />}
          <RowMenu label="More actions" trigger={<span className={buttonStyles({ variant: "outline", size: "sm", className: "w-full" })}>More actions</span>}
            items={[
              { label: "Manage sponsorship", href: "?tab=sponsorship" },
              ...(publicUrl ? [{ label: "Preview public profile", icon: <Eye className="size-4" aria-hidden />, href: publicUrl }] : []),
            ]} />
        </div>
      </div>
      {canWrite && (
        <form className="text-center">
          <ConfirmButton message={`Delete ${s.fullName}'s profile? This cannot be undone.`} formAction={remove} className="text-danger"><Trash2 className="size-4" aria-hidden /> Delete profile</ConfirmButton>
        </form>
      )}
    </aside>
  );
}

/** Breadcrumb, name, key facts and the status chips. */
export function TitleBlock({ s }: { s: StudentDetail }) {
  const age = ageOf(s);
  const facts = [genderText[s.gender], age === null ? null : `${age} years`, s.className, s.school].filter(Boolean).join("  •  ");
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <SlashTrail steps={[{ label: "Sponsorship" }, { label: "Children", href: "/admin/students" }, { label: "Child Details" }]} />
        <h1 className="text-heading leading-tight font-extrabold text-ink-900">{s.fullName}</h1>
        <p className="text-body text-ink-600">{facts || "No details recorded yet"}</p>
      </div>
      <div className="flex items-center gap-2">
        <GoBackButton label="Back to Children" fallbackHref="/admin/students" variant="outline" size="sm" />
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${s.published ? "bg-success/10 text-success" : "bg-ink-100 text-ink-600"}`}>
          <span aria-hidden className={`size-2 rounded-full ${s.published ? "bg-success" : "bg-ink-400"}`} />{s.published ? "Public" : "Hidden"}
        </span>
      </div>
    </div>
  );
}

