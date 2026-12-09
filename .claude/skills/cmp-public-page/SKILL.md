---
name: cmp-public-page
description: Step-by-step recipe for adding or changing a public page in apps/web (Next.js 16 App Router, Cache Components, localized /[lang] routes) — route files, metadata, content functions, translations, nav links and checks. Use when creating a new page or route such as /programmes/[slug], wiring a page to content, or adding it to the header/footer.
---

# Adding a public page

Public routes live under `apps/web/src/app/[lang]/(site)/` (the `(site)` group adds the header and footer; the sponsor portal sits in `(portal)` with its own app frame). `lang` is a **root param**
(`en | fr | sw | rw`); `src/proxy.ts` redirects bare paths like `/about` to the
visitor's language.

## Steps

1. **Route file** — `src/app/[lang]/(site)/<route>/page.tsx`, a Server Component:

   ```tsx
   import { getDictionary } from "@/i18n/dictionaries";
   import { pageMetadata } from "@/lib/metadata";
   import { PageHero } from "@/components/sections/page-hero";

   export async function generateMetadata() {
     const t = await getDictionary();
     return pageMetadata(t.pages.events.title, t.pages.events.intro);
   }

   export default async function EventsPage() {
     const t = await getDictionary();
     return (
       <>
         <PageHero title={t.pages.events.title} intro={t.pages.events.intro} image={images.events} />
         {/* sections */}
       </>
     );
   }
   ```

2. **Dynamic segments** (`[slug]`) must export `generateStaticParams` (Cache
   Components needs at least one value) and call `notFound()` for unknown slugs.
   Read `params` with `await params`.

3. **Content** comes from `src/content/*.ts` functions (`getProgrammes()`,
   `getNewsPost(slug)`, …). Never import raw arrays into pages — these functions
   will later call the API, so the page must not care where data comes from.

4. **Strings** — add every visible string to all four dictionaries
   (`src/i18n/dictionaries/{en,fr,sw,rw}.ts`). See `cmp-i18n`. TypeScript fails the
   build if a locale is missing a key.

5. **Links** — use `<LocalizedLink href="/events">` (adds `/<lang>` for you).
   Add the page to `src/config/navigation.ts` if it belongs in the header or footer.

6. **Layout** — compose from `components/sections` and `components/cards`
   (`cmp-design-system`). Wrap sections in `<Reveal>`/`<Stagger>` (`cmp-motion`).

## Cache Components gotchas (Next 16)

- No `new Date()`, `Math.random()`, `cookies()` or `headers()` directly in a
  prerendered component. Put them in a `"use cache"` function or behind `<Suspense>`.
- Do not export `runtime` or `dynamic` from route files.
- `next/root-params` (`lang()`) works in Server Components only. Client
  components get the locale via `useParams()` or a prop.
- If unsure about an API, read `apps/web/node_modules/next/dist/docs/`.

## Done checklist

- [ ] Renders at `/en/...`, `/fr/...`, `/sw/...`, `/rw/...`
- [ ] Unknown slug shows the 404 page
- [ ] `generateMetadata` sets title + description
- [ ] Looks right at 360px and 1280px
- [ ] `pnpm build` passes
