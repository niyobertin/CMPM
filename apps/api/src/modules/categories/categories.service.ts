import { slugify } from "@cmp/shared/validation";
import type { ProjectCategoryInput } from "@cmp/shared/project-categories";
import { dataSource } from "../../data-source";
import { ContentEntry, ProjectCategory } from "../../entities";
import { badRequest, notFound } from "../../lib/http";

const categories = () => dataSource.getRepository(ProjectCategory);

export const listCategories = (activeOnly = false) =>
  categories().find({ where: activeOnly ? { active: true } : {}, order: { sortOrder: "ASC", createdAt: "ASC" } });

export async function getCategory(id: string): Promise<ProjectCategory> {
  const category = await categories().findOneBy({ id });
  if (!category) throw notFound("Category not found");
  return category;
}

/** How many projects (published or not) are filed under each category slug. */
export async function projectCounts(): Promise<Record<string, number>> {
  const rows: { category: string | null; total: string }[] = await dataSource
    .getRepository(ContentEntry)
    .createQueryBuilder("e")
    .select("e.data ->> 'category'", "category")
    .addSelect("count(*)", "total")
    .where("e.type = 'programmes'")
    .groupBy("e.data ->> 'category'")
    .getRawMany();
  return Object.fromEntries(rows.filter((row) => row.category).map((row) => [row.category as string, Number(row.total)]));
}

async function uniqueSlug(requested: string | undefined, name: string, exceptId?: string): Promise<string> {
  const slug = requested?.trim() || slugify(name);
  if (!slug) throw badRequest("Please fix the highlighted fields.", { name: "Enter a name made of letters or numbers." });
  const taken = await categories().findOneBy({ slug });
  if (taken && taken.id !== exceptId) throw badRequest("Please fix the highlighted fields.", { name: "Another category already uses this name." });
  return slug;
}

export async function createCategory(input: ProjectCategoryInput, userId: string): Promise<ProjectCategory> {
  const slug = await uniqueSlug(input.slug, input.name.en);
  const { max } = (await categories().createQueryBuilder("c").select("max(c.sort_order)", "max").getRawOne()) ?? {};
  return categories().save(categories().create({ slug, name: input.name, active: input.active, sortOrder: (max ?? -1) + 1, updatedBy: userId }));
}

/** The address (slug) never changes after creation: projects refer to it. Only the names and the active switch do. */
export async function updateCategory(id: string, input: ProjectCategoryInput, userId: string): Promise<ProjectCategory> {
  const category = await getCategory(id);
  Object.assign(category, { name: input.name, active: input.active, updatedBy: userId });
  return categories().save(category);
}

export async function setActive(id: string, active: boolean, userId: string): Promise<ProjectCategory> {
  const category = await getCategory(id);
  category.active = active;
  category.updatedBy = userId;
  return categories().save(category);
}

/** Swaps a category with its neighbour in the menu order. */
export async function moveCategory(id: string, direction: "up" | "down"): Promise<void> {
  const list = await listCategories();
  const index = list.findIndex((category) => category.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
  await dataSource.transaction(async (manager) => {
    for (const [order, category] of list.entries()) await manager.update(ProjectCategory, category.id, { sortOrder: order });
  });
}

/** A category in use can't be deleted (its projects would lose their place); it can be switched off instead. */
export async function deleteCategory(id: string): Promise<ProjectCategory> {
  const category = await getCategory(id);
  const used = (await projectCounts())[category.slug] ?? 0;
  if (used > 0) throw badRequest(`${used} project${used === 1 ? " is" : "s are"} filed under “${category.name.en}”. Move them to another category first, or switch this one off instead.`);
  await categories().delete(id);
  return category;
}

/**
 * Checks the category chosen on a project: it must exist and be active. A project that already has an
 * inactive category may keep it (so editing other details isn't blocked).
 */
export async function assertProjectCategory(slug: unknown, currentSlug?: unknown): Promise<void> {
  const found = typeof slug === "string" ? await categories().findOneBy({ slug }) : null;
  if (!found || (!found.active && slug !== currentSlug)) throw badRequest("Please fix the highlighted fields.", { category: "Choose one of the active categories." });
}
