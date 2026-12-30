import { getProjectCategories } from "@/cms/store";
import { getCategoryLinks } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { pageMetadata } from "@/lib/metadata";
import { PLACEHOLDER_SLUG } from "@/lib/static-params";
import { ProjectsView } from "@/components/sections/projects-view";

/** One page per category in the dashboard. A category added later is rendered on its first visit. */
export async function generateStaticParams() {
  const categories = await getProjectCategories();
  return (categories.length ? categories.map((category) => category.slug) : [PLACEHOLDER_SLUG]).map((category) => ({ category }));
}

/** The page depends on the category, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[region]/[lang]/programmes/category/[category]">) {
  const { category } = await params;
  const [t, categories] = await Promise.all([getDictionary(), getCategoryLinks()]);
  const current = categories.find((item) => item.slug === category);
  if (!current) return {};
  const values = { category: current.label };
  return pageMetadata({ path: `/programmes/category/${category}`, title: fill(t.seo.category.title, values), description: fill(t.seo.category.description, values) });
}

/** The projects page filtered to one category; unknown or switched-off categories show "not found". */
export default async function ProjectCategoryPage({ params }: PageProps<"/[region]/[lang]/programmes/category/[category]">) {
  return <ProjectsView category={(await params).category} />;
}
