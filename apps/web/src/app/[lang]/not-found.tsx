import { Compass, Heart } from "lucide-react";
import { siteConfig } from "@/config/site";
import { notFoundLinks, withLabels } from "@/config/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import type { NavLink } from "@/components/layout/nav-links";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { SiteChrome } from "@/components/layout/site-chrome";

/** Sets the tab title on the server render; the <title> below keeps it after hydration, which otherwise restores the layout default. */
export async function generateMetadata() {
  const t = await getDictionary();
  return { title: t.pages.notFound.title };
}

export default async function NotFound() {
  const t = await getDictionary();
  const copy = t.pages.notFound;
  // Rendered outside the (site) group's layout, so it adds the public frame itself.
  return (
    <SiteChrome>
      <title>{`${copy.title} · ${siteConfig.shortName}`}</title>
      <Section tone="sand" className="text-center">
        <LostArt />
        <p className="mt-6 font-display text-6xl font-extrabold text-brand-700 sm:text-7xl">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-balance text-ink-900 sm:text-4xl">{copy.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-pretty text-ink-600">{copy.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <ButtonLink href="/">{copy.cta}</ButtonLink>
          <ButtonLink href="/donate" variant="donate">
            <Heart className="size-4" aria-hidden />
            {t.nav.donate}
          </ButtonLink>
        </div>
        <Suggestions title={copy.suggestions} links={withLabels(notFoundLinks, t.nav)} />
      </Section>
    </SiteChrome>
  );
}

/** A compass in a soft orange circle: "you took a wrong turn", without blame. */
function LostArt() {
  return (
    <div aria-hidden className="mx-auto grid size-24 place-items-center rounded-full bg-accent-50 sm:size-28">
      <Compass className="size-12 text-accent-600 sm:size-14" strokeWidth={1.5} />
    </div>
  );
}

/** Pill links to the pages most visitors are after, so a dead link still leads somewhere. */
function Suggestions({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <nav aria-labelledby="not-found-suggestions" className="mt-16">
      <h2 id="not-found-suggestions" className="text-sm font-semibold tracking-wide text-ink-500 uppercase">
        {title}
      </h2>
      <ul className="mt-4 flex flex-wrap justify-center gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <LocalizedLink
              href={link.href}
              className="inline-flex h-11 items-center rounded-full border border-ink-100 bg-white px-4 text-sm font-semibold text-ink-800 shadow-card transition-colors hover:border-brand-200 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {link.label}
            </LocalizedLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
