import { ListPager } from "@/components/ui/list-pager";
import { BookOpen, CalendarDays, Clock, Gamepad2, Globe, GraduationCap, Heart, Home, MapPin, Megaphone, Palette, School, Sparkles, Target, UserRound, Users, Utensils } from "lucide-react";
import Link from "next/link";
import { formatMoney } from "@cmp/shared/donations/config";
import { DetailCard, InfoList } from "@/components/admin/info-list";
import { buttonStyles } from "@/components/ui/button";
import { LinkBox } from "@/components/admin/link-box";
import type { StudentDetail } from "@/lib/api-types";
import { longDate, shortDate } from "../../giving-labels";
import { genderText } from "../child-columns";
import { ageOf, birthDateText } from "../student-age";
import { VisibilityToggle } from "../visibility-toggle";
import { agreementsOf } from "./sponsorships";

const born = (s: StudentDetail) => (s.dateOfBirth ? birthDateText(s.dateOfBirth) : s.birthYear ? `${s.birthYear} (year only)` : "");
const ageText = (s: StudentDetail) => { const age = ageOf(s); return age === null ? "" : `${age} years`; };
const columns = "grid gap-3 md:grid-cols-2 xl:grid-cols-3";

const education = (s: StudentDetail): [string, string][] => [["School", s.school], ["Current grade", s.className], ["Favorite subject", s.favoriteSubject]];
const interests = (s: StudentDetail): [string, string][] => [["Favorite subject", s.favoriteSubject], ["Favorite colour", s.favoriteColour], ["Favorite food", s.favoriteFood], ["Favorite game", s.favoriteGame], ["Dream", s.dream]];

export function OverviewTab({ s, params, canWrite, publicUrl, addUpdate }: { s: StudentDetail; params: Record<string, string | undefined>; canWrite: boolean; publicUrl: string | null; addUpdate: React.ReactNode }) {
  const sponsors = agreementsOf(s.contributions);
  const active = sponsors.filter((a) => a.status === "Active");
  const lead = active[0] ?? sponsors[0];
  return (
    <div className="grid gap-3 xl:grid-cols-3">
      <DetailCard title="Basic information">
        <InfoList rows={[
          ["Full name", s.fullName, UserRound], ["Date of birth", `${born(s)}${ageText(s) ? ` (${ageText(s)})` : ""}`, CalendarDays], ["Gender", genderText[s.gender] ?? "", Users],
          ["Location", s.location, MapPin], ["School", s.school, School], ["Grade", s.className, GraduationCap], ["Siblings", s.siblings === null ? "" : String(s.siblings), Users],
          ["Added", longDate(s.createdAt), CalendarDays], ["Last updated", longDate(s.updatedAt), Clock], ["Website visibility", s.published ? "Public" : "Hidden", Globe],
        ]} />
      </DetailCard>
      <DetailCard title="Family information">
        <InfoList rows={[["Father", s.fatherName, UserRound], ["Mother", s.motherName, UserRound], ["Siblings", s.siblings === null ? "" : `${s.siblings}`, Users], ["Family info", s.familyInfo, Home]]} />
      </DetailCard>
      <div className="space-y-3">
        <DetailCard title="Sponsorship summary" icon={Heart}>
          <InfoList rows={[
            ["Status", { needs_sponsor: "Available", partial: "Pending (partly funded)", funded: "Sponsored" }[s.funding.status]],
            ["Active sponsors", String(active.length)],
            ["Sponsor", canWrite && lead ? lead.sponsor : null],
            ["Monthly goal", formatMoney(s.goalMinor, "USD")],
            ["Frequency", lead ? (lead.frequency === "monthly" ? "Monthly" : "One-time") : null],
            ["Start date", lead?.start ? shortDate(lead.start) : null],
            ["Last payment", lead?.lastPayment ? shortDate(lead.lastPayment) : null],
            ["Next payment", lead?.nextPayment ? shortDate(lead.nextPayment) : null],
          ]} />
          <Link href="?tab=sponsorship" replace scroll={false} className={`${buttonStyles({ variant: "outline", size: "sm" })} mt-2 w-full`}>View sponsorship</Link>
        </DetailCard>
        <DetailCard title="Quick details">
          <InfoList rows={[["Favorite subject", s.favoriteSubject, BookOpen], ["Favorite colour", s.favoriteColour, Palette], ["Favorite food", s.favoriteFood, Utensils], ["Favorite game", s.favoriteGame, Gamepad2], ["Dream", s.dream, Target]]} />
        </DetailCard>
      </div>
      <DetailCard title="Website visibility" icon={Sparkles} className="xl:col-span-2">
        <div className="mb-2 flex items-center justify-between gap-2 text-body">
          <span className="text-ink-600">Shown on the public site</span>
          <VisibilityToggle id={s.id} code={s.code} published={s.published} canWrite={canWrite} />
        </div>
        <InfoList rows={[
          ["Guardian consent", s.consent ? "Recorded" : "Not recorded"],
          ["Public page", publicUrl ? <a key="p" href={publicUrl} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">Preview public profile</a> : "Not available"],
        ]} />
        {publicUrl && <div className="mt-2"><LinkBox url={publicUrl} message={`Help sponsor ${s.fullName.split(/\s+/)[0]}:`} subject={`Sponsor ${s.fullName.split(/\s+/)[0]}`} /></div>}
        <p className="mt-2 text-caption text-ink-500">Public: full name, age, grade, location, background and the favourites. Staff only: school, family details, documents and sponsors.</p>
      </DetailCard>
      <DetailCard title="Updates for sponsors" icon={Megaphone} actions={addUpdate}>
        {s.updates.length === 0 ? <p className="text-body text-ink-500">No updates yet.</p> : (
          <><ul className="divide-y divide-ink-100 text-body">{s.pages.updates.items.map((u) => <li key={u.id} className="py-1.5"><p className="font-semibold">{u.title} <span className="text-caption font-normal text-ink-400">{longDate(u.createdAt)}</span></p><p className="text-ink-600">{u.body}</p></li>)}</ul><ListPager params={params} name="updates" list={s.pages.updates} /></>
        )}
      </DetailCard>
    </div>
  );
}

export function FamilyTab({ s }: { s: StudentDetail }) {
  return (
    <div className={columns}>
      <DetailCard title="Parents" icon={Home}><InfoList rows={[["Father", s.fatherName], ["Mother", s.motherName]]} /></DetailCard>
      <DetailCard title="Household" icon={Home}><InfoList rows={[["Siblings", s.siblings], ["Guardian", null]]} /><p className="mt-1 text-caption text-ink-500">Guardian details are not recorded separately yet; use family information.</p></DetailCard>
      <DetailCard title="Family information (staff only)" icon={Home}><InfoList rows={[["Notes", s.familyInfo]]} /></DetailCard>
      <DetailCard title="Family background (public)" icon={Home} className="md:col-span-2 xl:col-span-3"><p className="text-body whitespace-pre-line text-ink-800">{s.background || "—"}</p></DetailCard>
    </div>
  );
}

export function EducationTab({ s, progress }: { s: StudentDetail; progress: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <DetailCard title="Current school" icon={BookOpen}><InfoList rows={education(s)} /></DetailCard>
      {progress}
    </div>
  );
}

export function InterestsTab({ s }: { s: StudentDetail }) {
  return (
    <div className={columns}>
      <DetailCard title="Favourites" icon={Palette}><InfoList rows={interests(s).slice(0, 4)} /></DetailCard>
      <DetailCard title="Dream" icon={Sparkles}><p className="text-body font-semibold text-ink-900">{s.dream || "—"}</p></DetailCard>
      <DetailCard title="Story" icon={Heart}><p className="text-body whitespace-pre-line text-ink-800">{s.background || "—"}</p></DetailCard>
    </div>
  );
}
