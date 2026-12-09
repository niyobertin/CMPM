import { getPublicStudents } from "@/content/students";
import { intlLocales } from "@/i18n/config";
import { ChildrenBrowser } from "@/components/sponsorship/children-browser";
import type { ViewProps } from "./portal-views";

/** The public list of children, inside the portal so the sidebar stays in reach. */
export async function DiscoverView({ t, locale }: ViewProps) {
  const students = await getPublicStudents();
  return (
    <div>
      {students.length > 0 ? <ChildrenBrowser students={students} t={t.child} intlLocale={intlLocales[locale]} /> : <p className="rounded-xl border border-ink-100 bg-white p-6 text-ink-600 shadow-xs">{t.child.empty}</p>}
    </div>
  );
}
