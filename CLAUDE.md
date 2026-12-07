# CMP Ministries Platform

Public multilingual website, donation engine and admin back office for
Comfort My People (CMP) Ministries, Rwanda. Full scope and deadlines live in
`docs/blueprint.md`.

## Repo layout

```
apps/web        Next.js 16 (App Router) public site — later also /admin
packages/*      shared code (types, ui) when a second app needs it
.claude/skills  agent skills — read the matching one before you start a task
```

## Stack

Next.js 16 (Cache Components on) · React 19 · TypeScript (strict) ·
Tailwind CSS v4 · `motion` for animation · `lucide-react` icons · pnpm workspaces.

## Commands (run from repo root)

- `pnpm dev` — dev server on http://localhost:3000
- `pnpm build` — production build (also runs type checks)
- `pnpm lint` / `pnpm typecheck`

## Skills — load before working in that area

| Task | Skill |
| --- | --- |
| Any UI: colours, type, spacing, components | `cmp-design-system` |
| Anything that moves | `cmp-motion` |
| New public page or route | `cmp-public-page` |
| UI strings / translations | `cmp-i18n` |
| Writing or reviewing any code | `cmp-code-style` |

## Non-negotiables

- Four locales on every public page: `en`, `fr`, `sw`, `rw`. No hard-coded UI text.
- The amber/orange **Donate** call to action is visible on every screen, mobile included.
- Mobile first: most donors use low-end Android phones on 3G.
- Short functions, small components, one job each (see `cmp-code-style`).
- This Next.js version differs from older ones: check `apps/web/node_modules/next/dist/docs/` before using an API you are unsure of.
