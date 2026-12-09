---
name: cmp-code-style
description: Code style for the CMP Ministries codebase — readable TypeScript, short functions, small focused React components, naming, file layout, Tailwind class hygiene and review checklist. Use when writing, refactoring or reviewing any code in this repo.
---

# CMP code style

Goal: a new developer can read any file top to bottom and understand it in a
minute. Prefer boring, obvious code.

## Size limits (soft, but justify going over)

- **Functions: ≤ 25 lines**, one job, ≤ 3 parameters (use an options object beyond that).
- **Components: ≤ 80 lines.** If JSX scrolls, extract a sub-component.
- **Files: ≤ 200 lines.** One exported component per file (small private helpers are fine).
- Nesting: ≤ 3 levels of indentation in logic. Use early returns.

## Naming

- Files: `kebab-case.tsx`. Components: `PascalCase`. Functions/vars: `camelCase`.
- Name by intent: `getUpcomingEvents()`, not `filterData()`. Booleans read as
  questions: `isActive`, `hasConsent`.
- Event handlers: `handleX` inside, `onX` as props.

## React and Next.js

- Server Components by default. Add `"use client"` only for state, effects,
  browser APIs or motion — and keep that component as small as possible.
- Props: a named `type XProps = {...}` above the component. No `React.FC`.
- Data access only through `src/content/*` (later the API client). Pages never
  hold data arrays.
- Lists render with stable `key`s from data (`slug`, `id`), never the index.
- No `any`. No non-null `!` unless the line above proves it.

## Tailwind

- Use design tokens only (see `cmp-design-system`). No arbitrary values like `w-[437px]`.
- Merge conditional classes with `cn()` from `@/lib/cn`.
- Order classes: layout → box → typography → colour → state (Prettier's
  Tailwind plugin sorts them — run `pnpm format`).
- Repeated class strings (3+ uses) become a component or a variant, not a copy.

## Folder layout (`apps/web/src`)

```
app/[lang]/(site)  public routes only — thin, compose sections
app/[lang]/(portal) sponsor portal (own sidebar app frame)
components/ui      primitives (Button, Section…)
components/layout  header, footer, nav
components/sections page sections
components/cards   content cards
components/motion  animation primitives
content/           data access functions + types
config/            site config, navigation
i18n/              locales, dictionaries
lib/               small pure helpers (cn, format, metadata)
```

## Comments

Explain **why**, not what. A `// TODO(api):` marks mock data or behaviour to
replace when the backend lands.

## Review checklist

- [ ] Each function does one thing and its name says what
- [ ] No component over ~80 lines, no file over ~200
- [ ] No hard-coded UI text (all through dictionaries)
- [ ] No raw colours or arbitrary Tailwind values
- [ ] Images have `alt` and `sizes`
- [ ] `pnpm lint && pnpm typecheck` clean
