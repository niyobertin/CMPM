import { pagesQuery } from "@/lib/list-pages";
import { connection } from "next/server";
import { CalendarClock, Coins, Handshake, Wallet } from "lucide-react";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { getStudent, getStudentActivity, getStudentLetters, getStudentRecords } from "@/cms/sponsorship-store";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { TabBar } from "@/components/admin/tab-bar";
import { siteConfig } from "@/config/site";
import { addProgressAction, addUpdateAction, allocateAction, deleteStudentAction, saveStudentAction, uploadDocumentAction } from "../actions";
import { ProfileCard, TitleBlock } from "./child-header";
import { EducationTab, FamilyTab, InterestsTab, OverviewTab } from "./profile-tabs";
import { AllocateButton, DocumentButton, ProgressButton, UpdateButton } from "./record-modals";
import { ActivityTab, DocumentsTab, LettersTab, ProgressPanel, SponsorshipTab } from "./record-tabs";
import { agreementsOf, monthsSponsored, receivedByCurrency } from "./sponsorships";

export const metadata = { title: "Child profile" };

/** Public site address: the real domain in production, this server in development. */
const siteBase = process.env.NODE_ENV === "production" ? siteConfig.url : "http://localhost:3000";

const tabIds = ["overview", "sponsorship", "family", "education", "interests", "documents", "letters", "activity"] as const;
type Tab = (typeof tabIds)[number];

const joinMoney = (totals: Map<string, number>) => [...totals].map(([currency, minor]) => formatMoney(minor, currency)).join(" · ") || "—";

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePermission("sponsorship:read");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const s = await getStudent(id, pagesQuery(query, ["contributions", "updates"])).catch(() => null);
  if (!s) notFound();
  const tab: Tab = tabIds.find((t) => t === query.tab) ?? "overview";
  const canWrite = can(user.role, "sponsorship:write");
  const canFund = can(user.role, "donations:write");
  const records = await getStudentRecords(s.id, pagesQuery(query, ["progress", "documents"]));

  // Who is still paying depends on today's date, so this is worked out per request.
  await connection();
  const agreements = agreementsOf(s.contributions);
  const active = agreements.filter((a) => a.status === "Active");
  const monthly = new Map<string, number>();
  for (const a of active) monthly.set(a.currency, (monthly.get(a.currency) ?? 0) + a.amountMinor);
  const months = monthsSponsored(agreements);
  const publicUrl = s.published && s.consent ? `${siteBase}/en/sponsor/child/${s.code}` : null;
  const tabs = tabIds.map((t) => ({ id: t, label: t[0].toUpperCase() + t.slice(1), href: `?tab=${t}` }));

  return (
    <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <ProfileCard s={s} canWrite={canWrite} save={saveStudentAction.bind(null, s.id)} remove={deleteStudentAction.bind(null, s.id, s.code)} publicUrl={publicUrl} />
      <div className="min-w-0">
      <TitleBlock s={s} />
      <TabBar tabs={tabs} active={tab} label="Child profile sections" />
      <StatGrid>
        <StatCard icon={Handshake} label="Active sponsors" value={active.length} />
        <StatCard icon={Coins} label="Monthly commitment" value={joinMoney(monthly)} tone="accent" />
        <StatCard icon={Wallet} label="Payments received" value={joinMoney(receivedByCurrency(s.contributions))} tone="success" />
        <StatCard icon={CalendarClock} label="Sponsorship duration" value={months === null ? "—" : `${months} ${months === 1 ? "month" : "months"}`} tone="sky" />
      </StatGrid>
      {tab === "overview" && <OverviewTab s={s} params={query} canWrite={canWrite} publicUrl={publicUrl} addUpdate={canWrite && <UpdateButton action={addUpdateAction.bind(null, s.id, s.code)} />} />}
      {tab === "sponsorship" && <SponsorshipTab s={s} params={query} allocate={canFund && <AllocateButton action={allocateAction.bind(null, s.id, s.code)} availableRwf={records.fundAvailableRwf} />} />}
      {tab === "family" && <FamilyTab s={s} />}
      {tab === "education" && <EducationTab s={s} progress={<ProgressPanel s={s} records={records} params={query} canWrite={canWrite} add={canWrite && <ProgressButton action={addProgressAction.bind(null, s.id, s.code)} />} />} />}
      {tab === "interests" && <InterestsTab s={s} />}
      {tab === "documents" && <DocumentsTab s={s} records={records} params={query} canWrite={canWrite} upload={canWrite && <DocumentButton action={uploadDocumentAction.bind(null, s.id)} />} />}
      {tab === "letters" && <LettersTab s={s} params={query} letters={await getStudentLetters(s.id, pagesQuery(query, ["all"]))} />}
      {tab === "activity" && <ActivityTab params={query} items={await getStudentActivity(s.id, pagesQuery(query, ["all"]))} />}
      </div>
    </div>
  );
}