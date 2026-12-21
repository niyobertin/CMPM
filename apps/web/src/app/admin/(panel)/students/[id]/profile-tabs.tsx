import { BookOpen, Heart, Home, Megaphone, Palette, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { formatMoney } from "@cmp/shared/donations/config";
import { DetailCard, InfoList } from "@/components/admin/info-list";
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

const personal = (s: StudentDetail): [string, string | null][] => [
  ["Full name", s.fullName], ["Date of birth", born(s)], ["Age", ageText(s)], ["Gender", genderText[s.gender] ?? ""], ["Location", s.location],
  ["Profile status", s.published && s.consent ? "Active · public" : "Active · hidden"], ["Date added", longDate(s.createdAt)],
];
const education = (s: StudentDetail): [string, string][] => [["School", s.school], ["Current grade", s.className], ["Favorite subject", s.favoriteSubject]];
const family = (s: StudentDetail): [string, string | number | null][] => [["Father", s.fatherName], ["Mother", s.motherName], ["Siblings", s.siblings], ["Family information", s.familyInfo]];
const interests = (s: StudentDetail): [string, string][] => [["Favorite subject", s.favoriteSubject], ["Favorite colour", s.favoriteColour], ["Favorite food", s.favoriteFood], ["Favorite game", s.favoriteGame], ["Dream", s.dream]];

export function OverviewTab({ s, canWrite, publicUrl, addUpdate }: { s: StudentDetail; canWrite: boolean; publicUrl: string | null; addUpdate: React.ReactNode }) {
  const sponsors = agreementsOf(s.contributions);
  const active = sponsors.filter((a) => a.status === "Active");
  const lead = active[0] ?? sponsors[0];
  return (
    <div className={columns}>
      <DetailCard title="Personal information" icon={UserRound}><InfoList rows={[...personal(s), ["Last updated", longDate(s.updatedAt)]]} /></DetailCard>
      <DetailCard title="Education summary" icon={BookOpen}><InfoList rows={education(s)} /></DetailCard>
      <DetailCard title="Family summary" icon={Home}><InfoList rows={family(s)} /></DetailCard>
      <DetailCard title="Sponsorship summary" icon={Heart} actions={<Link href="?tab=sponsorship" replace scroll={false} className="text-caption font-semibold text-brand-700 hover:underline">View sponsorship</Link>}>
        <InfoList rows={[
          ["Status", { needs_sponsor: "Available", partial: "Pending (partly funded)", funded: "Sponsored" }[s.funding.status]],
          ["Active sponsors", String(active.length)],
          ["Sponsor", canWrite && lead ? lead.sponsor : null],
          ["Started", lead?.start ? shortDate(lead.start) : null],
          ["Monthly goal", formatMoney(s.goalMinor, "USD")],
          ["Frequency", lead ? lead.frequency : null],
          ["Last payment", lead?.lastPayment ? shortDate(lead.lastPayment) : null],
          ["Next expected", lead?.nextPayment ? shortDate(lead.nextPayment) : null],
        ]} />
      </DetailCard>
      <DetailCard title="Interests and aspirations" icon={Palette}><InfoList rows={interests(s)} /></DetailCard>
      <DetailCard title="Website visibility" icon={Sparkles}>
        <div className="mb-2 flex items-center justify-between gap-2 text-body">
          <span className="text-ink-500">Shown on the public site</span>
          <VisibilityToggle id={s.id} code={s.code} published={s.published} canWrite={canWrite} />
        </div>
        <InfoList rows={[
          ["Guardian consent", s.consent ? "Recorded" : "Not recorded"],
          ["Public page", publicUrl ? <a key="p" href={publicUrl} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">Preview public profile</a> : "Not available"],
        ]} />
        {publicUrl && <div className="mt-2"><LinkBox url={publicUrl} message={`Help sponsor ${s.fullName.split(/\s+/)[0]}:`} subject={`Sponsor ${s.fullName.split(/\s+/)[0]}`} /></div>}
        <p className="mt-2 text-caption text-ink-500">Public: first name, age, grade, location, background and the favourites. Staff only: surname, school, family details, documents and sponsors.</p>
      </DetailCard>
      <DetailCard title="Updates for sponsors" icon={Megaphone} actions={addUpdate} className="md:col-span-2 xl:col-span-3">
        {s.updates.length === 0 ? <p className="text-body text-ink-500">No updates yet.</p> : (
          <ul className="divide-y divide-ink-100 text-body">{s.updates.map((u) => <li key={u.id} className="py-1.5"><p className="font-semibold">{u.title} <span className="text-caption font-normal text-ink-400">{longDate(u.createdAt)}</span></p><p className="text-ink-600">{u.body}</p></li>)}</ul>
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
