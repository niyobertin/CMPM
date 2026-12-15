import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Suspense } from "react";
import { matchesAll, searchTerms } from "@cmp/shared/search";
import { getEvents } from "@/content/events";
import { getNewsPosts } from "@/content/news";
import { photos } from "@/content/photos";
import { getRegionalProgrammes } from "@/content/programmes";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { trail } from "@/lib/trail";
import { buttonStyles } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { PageHero } from "@/components/sections/page-hero";

export const metadata: Metadata = { robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ q?: string }> };
type Hit = { href: string; title: string; text: string };

export default async function SearchPage(props: Props) {
  const t = await getDictionary();
  return (
    <>
      <PageHero compact breadcrumbs={trail(t, t.pages.search.title)} title={t.pages.search.title} intro={t.pages.search.intro} image={photos.greetingChildren} />
      <Section>
        <Suspense>
          <Results {...props} t={t} />
        </Suspense>
      </Section>
    </>
  );
}

async function Results({ searchParams, t }: Props & { t: Dictionary }) {
  const query = ((await searchParams).q ?? "").trim().slice(0, 80);
  const copy = t.pages.search;
  const terms = searchTerms(query);
  const groups = terms.length > 0 ? await findHits(terms, copy) : [];
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  return (
    <div className="mx-auto max-w-3xl">
      <SearchForm query={query} copy={copy} />
      {query && terms.length === 0 && <p className="mt-8 text-ink-600">{copy.short}</p>}
      {terms.length > 0 && total === 0 && <p role="status" className="mt-8 text-ink-600">{fill(copy.none, { query })}</p>}
      {total > 0 && <p role="status" className="mt-8 text-sm font-semibold text-ink-500">{fill(copy.found, { count: String(total), query })}</p>}
      {groups.filter((group) => group.hits.length > 0).map((group) => (
        <section key={group.title} className="mt-8">
          <h2 className="text-xl font-semibold text-ink-900">{group.title}</h2>
          <ul className="mt-3 divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-white">
            {group.hits.map((hit) => (
              <li key={hit.href}>
                <LocalizedLink href={hit.href} className="block p-4 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none">
                  <span className="font-semibold text-ink-900">{hit.title}</span>
                  {hit.text && <span className="mt-1 line-clamp-2 block text-sm text-ink-600">{hit.text}</span>}
                </LocalizedLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SearchForm({ query, copy }: { query: string; copy: Dictionary["pages"]["search"] }) {
  return (
    <form action="" method="get" role="search" className="flex gap-2">
      <label className="sr-only" htmlFor="site-search">{copy.label}</label>
      <input id="site-search" name="q" type="search" defaultValue={query} placeholder={copy.placeholder} maxLength={80} className="h-12 min-w-0 flex-1 rounded-lg border border-ink-200 bg-white px-4 text-base focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none" />
      <button type="submit" className={buttonStyles({ variant: "primary" })}>
        <Search className="size-4" aria-hidden /> {copy.button}
      </button>
    </form>
  );
}

/** Looks through projects, news and events in the visitor's language. */
async function findHits(terms: string[], copy: Dictionary["pages"]["search"]) {
  const [programmes, news, events] = await Promise.all([getRegionalProgrammes(), getNewsPosts(), getEvents()]);
  const keep = <T,>(items: T[], pick: (item: T) => Hit & { search: string }) =>
    items.map(pick).filter((item) => matchesAll(item.search, terms)).slice(0, 10);
  return [
    { title: copy.programmes, hits: keep(programmes, (p) => ({ href: `/programmes/${p.slug}`, title: p.title, text: p.summary, search: `${p.title} ${p.summary} ${p.location}` })) },
    { title: copy.news, hits: keep(news, (n) => ({ href: `/news/${n.slug}`, title: n.title, text: n.excerpt, search: `${n.title} ${n.excerpt}` })) },
    { title: copy.events, hits: keep(events, (e) => ({ href: `/events/${e.slug}`, title: e.title, text: e.summary, search: `${e.title} ${e.summary} ${e.location}` })) },
  ];
}
