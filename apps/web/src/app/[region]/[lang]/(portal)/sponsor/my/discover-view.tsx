import { Users } from "lucide-react";
import { getPublicStudents } from "@/content/students";
import { intlLocales } from "@/i18n/config";
import { ChildrenBrowser } from "@/components/sponsorship/children-browser";
import { EmptyState } from "@/components/ui/empty-state";
import type { ViewProps } from "./portal-views";

/** The public list of children, inside the portal so the sidebar stays in reach. */
export async function DiscoverView({ t, locale }: ViewProps) {
  const students = await getPublicStudents();
  return (
    <div>
      {students.length > 0 ? (
        <ChildrenBrowser students={students} t={t.child} intlLocale={intlLocales[locale]} labels={{ pagination: t.pagination, noMatchTitle: t.empty.noMatchTitle, clearFilters: t.empty.clearFilters }} />
      ) : (
        <EmptyState icon={Users} title={t.empty.children.title} description={t.child.empty} />
      )}
    </div>
  );
}
