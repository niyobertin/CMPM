import type { Crumb } from "@/components/ui/breadcrumbs";
import type { Dictionary } from "@/i18n/dictionaries";

export type Trail = { label: string; items: Crumb[] };

/**
 * The breadcrumb trail of a public page: Home, then any parent pages, then the page itself.
 * trail(t, post.title, { href: "/news", label: t.nav.news }) → Home › News › post title.
 */
export function trail(t: Dictionary, current: string, ...parents: Crumb[]): Trail {
  return { label: t.nav.breadcrumb, items: [{ href: "/", label: t.nav.home }, ...parents, { label: current }] };
}
