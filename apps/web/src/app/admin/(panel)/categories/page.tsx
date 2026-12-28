import { ListPager } from "@/components/ui/list-pager";
import { offsetOf, pagesQuery } from "@/lib/list-pages";
import type { Metadata } from "next";
import { ArrowDown, ArrowUp, Eye, EyeOff, Tags, Trash2 } from "lucide-react";
import Link from "next/link";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { listCategoryPage, type AdminCategory } from "@/cms/admin-store";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EmptyList } from "@/components/admin/empty-list";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { deleteCategoryAction, moveCategoryAction, setCategoryActive } from "./actions";
import { EditCategoryButton, NewCategoryButton } from "./category-forms";

export const metadata: Metadata = { title: "Project categories" };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePermission("content:read");
  const canWrite = can(user.role, "content:write");
  const params = await searchParams;
  const { all: categories, pages } = await listCategoryPage(pagesQuery(params, ["all"]));
  return (
    <>
      <PageHeader title="Project categories" description="The Projects menu on the website and the category choice on every project are built from this list." actions={canWrite && <NewCategoryButton />} />
      {categories.length === 0 ? (
        <EmptyList icon={Tags} title="No categories yet" description="Add a category and it appears in the Projects menu and on the project form." />
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
          {pages.all.items.map((category, i) => {
            const index = offsetOf(pages.all) + i;
            return <CategoryRow key={category.id} n={index + 1} category={category} canWrite={canWrite} isFirst={index === 0} isLast={index === categories.length - 1} />;
          })}
        </ul>
      )}
      {categories.length > 0 && <ListPager params={params} name="all" list={pages.all} />}
    </>
  );
}

type RowProps = { n: number; category: AdminCategory; canWrite: boolean; isFirst: boolean; isLast: boolean };

function CategoryRow({ n, category, canWrite, isFirst, isLast }: RowProps) {
  const name = category.name.en;
  const used = category.projects > 0;
  return (
    <li className="flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap sm:p-4">
      <span className="w-6 text-center text-caption font-semibold text-ink-400 tabular-nums">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink-900">{name}</p>
        <div className="mt-1 flex items-center gap-2 text-caption text-ink-500">
          <StatusBadge tone={category.active ? "active" : "inactive"}>{category.active ? "Active" : "Inactive"}</StatusBadge>
          <Link href="/admin/content/programmes" className="hover:text-brand-700">{category.projects} {category.projects === 1 ? "project" : "projects"}</Link>
        </div>
      </div>
      {canWrite && (
        <div className="flex items-center gap-1">
          <ActionButton look="icon" label="Move up" disabled={isFirst} action={moveCategoryAction.bind(null, category.id, "up")} success={`Moved “${name}” up.`}><ArrowUp className="size-4" /></ActionButton>
          <ActionButton look="icon" label="Move down" disabled={isLast} action={moveCategoryAction.bind(null, category.id, "down")} success={`Moved “${name}” down.`}><ArrowDown className="size-4" /></ActionButton>
          <ActionButton look="icon" label={category.active ? "Deactivate" : "Activate"} action={setCategoryActive.bind(null, category.id, !category.active)} success={category.active ? `“${name}” is hidden from the menu.` : `“${name}” is back in the menu.`}>
            {category.active ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </ActionButton>
          <EditCategoryButton category={category} />
          <form>
            <ConfirmButton label={`Delete ${name}`} message={used ? `“${name}” still has ${category.projects} project(s). Move them to another category first, or deactivate it instead.` : `Delete the category “${name}”? This cannot be undone.`} successMessage={`“${name}” deleted.`} formAction={deleteCategoryAction.bind(null, category.id)} className="px-2 text-danger hover:bg-danger/10">
              <Trash2 className="size-4" aria-hidden />
            </ConfirmButton>
          </form>
        </div>
      )}
    </li>
  );
}
