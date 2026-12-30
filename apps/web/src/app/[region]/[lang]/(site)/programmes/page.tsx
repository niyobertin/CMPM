import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ProjectsView } from "@/components/sections/projects-view";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata({ path: "/programmes", ...t.seo.work });
}

export default function ProgrammesPage() {
  return <ProjectsView />;
}
