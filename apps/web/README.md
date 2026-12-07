# CMP Ministries — web app

Public multilingual website (`/en`, `/fr`, `/sw`, `/rw`) and the staff dashboard (`/admin`).

## First-time setup

Requirements: Node 22+, pnpm, PostgreSQL 14+.

```bash
pnpm install                       # from the repo root
createdb cmpm_dev                  # or any empty PostgreSQL database
cp apps/web/.env.example apps/web/.env.local
# edit .env.local: DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD (10+ characters)
pnpm db:migrate                    # creates the tables
pnpm db:seed                       # loads the current content, photo library and first administrator
pnpm dev                           # http://localhost:3000 and http://localhost:3000/admin
```

Without `DATABASE_URL` the public site still runs and serves the built-in sample
content; the dashboard shows setup instructions instead of the login form.

## Commands (repo root)

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` | Production build (type checks included) |
| `pnpm lint` / `pnpm typecheck` | Code checks |
| `pnpm db:generate` | Create a migration after changing `src/db/schema.ts` |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Load built-in content (safe to re-run; never overwrites edits) |

## How content works

- Every editable item (news, events, programmes, testimonials, team, gallery, partners)
  is a row in `content_entries`. Its fields are defined once in `src/cms/resources.ts`;
  the admin form, validation and list are generated from that definition.
- Text fields store all four languages. Empty translations fall back to English.
- Public pages read published entries through `src/cms/store.ts` (`"use cache"` +
  `cacheTag`). Saving in the dashboard calls `updateTag`, so changes appear immediately
  while pages stay static and fast.
- Site settings (impact figures, contact details, social links, card donation link)
  live in the `settings` table, defined in `src/cms/settings-defs.ts`.
- Uploads are resized to WebP (max 2000 px) and stripped of EXIF/GPS data. They go to
  Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, otherwise to `UPLOAD_DIR` on disk.

## Staff roles

| Role | Can |
| --- | --- |
| Administrator | Everything, including staff accounts, settings and the audit log |
| Content editor | Content, media, contact messages and newsletter subscribers |
| Finance | Read-only content (donation reports later) |
| Read only | Read-only content |

Sign-ins, failed sign-ins (5 failures lock an email for 15 minutes), content changes,
uploads, deletions and exports are recorded in the audit log.

## Deploying (Vercel)

Root directory `apps/web`, environment variables `DATABASE_URL` (e.g. Neon Postgres),
`BLOB_READ_WRITE_TOKEN` (Vercel Blob) and `ENABLE_EXPERIMENTAL_COREPACK=1`. Run
`pnpm db:migrate` and `pnpm db:seed` against the production database once.
Note: Vercel limits request bodies to 4.5 MB, so very large photos should be resized before upload.
