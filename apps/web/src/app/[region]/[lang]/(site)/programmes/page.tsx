import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ProjectsView } from "@/components/sections/projects-view";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.work.title, t.pages.work.intro);
}

export default function ProgrammesPage() {
  return <ProjectsView />;
}
