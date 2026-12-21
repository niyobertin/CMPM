# CMP Ministries Platform

Public multilingual website, donation engine and admin back office for
Comfort My People (CMP) Ministries, Rwanda. Full scope and deadlines live in
`docs/blueprint.md`.

## Repo layout

```
apps/web        Next.js 16 frontend: public site /[lang] + sponsor portal /[lang]/sponsor/my + staff dashboard /admin (no database access)
apps/api        Express 5 + TypeORM + PostgreSQL REST API (all data, auth, uploads, payments)
packages/shared TypeScript shared by both: content definitions, validation, enums, seed content
.claude/skills  agent skills — read the matching one before you start a task
```

## Stack

Next.js 16 (Cache Components on) · React 19 · TypeScript (strict) ·
Tailwind CSS v4 · `motion` for animation · `lucide-react` icons · pnpm workspaces ·
API: Express 5 · TypeORM · PostgreSQL · zod · Cloudinary (uploads) · exceljs.
Each app keeps its own dependencies; `@cmp/shared` is plain TypeScript (zod only).

## Where things live

- `apps/api/src/modules/<area>/` — routes + service per feature; `entities/`, `migrations/`, `auth/`
- `apps/web/src/lib/api.ts` — the only way the web app reaches data
- `apps/web/src/cms/` — public reads (`store.ts`, cached) and dashboard reads (`admin-store.ts`)
- `apps/web/src/app/admin/` — dashboard (English UI; content is edited in all four languages)
- `packages/shared/src/` — `resources.ts` (content types), `validation.ts`, `enums.ts`, `permissions.ts`, `seed/`

## Docs

- `docs/operations.md` — backups (`ops/backup.sh`), restore check (`ops/restore-check.sh`), deploys, secrets
- `docs/payments-and-sms.md` — Paypack (MTN + Airtel), Stripe (cards), optional receipt SMS (bulk SMS is handled outside this platform)
- `docs/handover/` — staff, finance and admin guides, verification checklist
- `docs/deploy.md` — Vercel (web), Render (API + Postgres, `render.yaml`), domain, CI
- `docs/notifications.md` — notification events, recipients, outbox rules, real-time bell, Stripe recurring webhooks
- `docs/donations.md` — donation settings, provider access, open decisions

## Skills — load before working in that area

| Task | Skill |
| --- | --- |
| Any UI: colours, type, spacing, components | `cmp-design-system` |
| Anything that moves | `cmp-motion` |
| New public page or route | `cmp-public-page` |
| UI strings / translations | `cmp-i18n` |
| Writing or reviewing any code | `cmp-code-style` |

## Non-negotiables

- New editable content type? Add it to `packages/shared/src/resources.ts` — dashboard and API build from it.
- The web app never touches the database; every rule is enforced in the API (permissions, validation, audit).
- Schema changes: edit an entity, generate a TypeORM migration, list it in `migrations/index.ts`.
- Four locales on every public page: `en`, `fr`, `sw`, `rw`. No hard-coded UI text.
- The gold (`accent-500`) **Donate** call to action is visible on every screen, mobile included.
- Mobile first: most donors use low-end Android phones on 3G.
- Short functions, small components, one job each (see `cmp-code-style`).
- This Next.js version differs from older ones: check `apps/web/node_modules/next/dist/docs/` before using an API you are unsure of.
