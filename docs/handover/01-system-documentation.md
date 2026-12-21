# System Documentation

**CMP Ministries Platform** — public multilingual website, donation engine, sponsor portal and staff dashboard for Comfort My People (CMP) Ministries, Rwanda.

| | |
| --- | --- |
| Document | Technical system documentation (handover volume 1 of 5) |
| Audience | Developers, system administrators, technical reviewers |
| Repository | GitHub — `niyobertin/…` (monorepo, `main` branch is production) |
| Status of this document | Written 21 December 2026 from the code as delivered |

## 1. Purpose and scope

The platform lets the Ministry:

- publish a four-language website (English, French, Kiswahili, Kinyarwanda) with news, events, programmes, campaigns, testimonials, gallery, team and partners;
- accept donations by **mobile money** (MTN MoMo and Airtel Money through Paypack) and **card** (Stripe), once or monthly, and record **in-kind gifts**;
- manage **children's sponsorship**: child profiles (with guardian consent), sponsors, sponsorship agreements, sponsor-to-child letters, progress reports and private documents;
- give sponsors a **portal** to see the children they support, their payments, receipts and letters;
- run the back office: staff accounts and roles, reports, reconciliation of bank settlements, notifications, audit log and backups.

Out of scope (handled elsewhere): bulk SMS campaigns, accounting software, the Ministry's email mailboxes.

## 2. Architecture

![Architecture](pdf-build/diagrams/architecture.svg)

The system is a **pnpm monorepo** with three packages:

| Package | Path | Role |
| --- | --- | --- |
| Website | `apps/web` | Next.js 16 (App Router, Cache Components) frontend: public site `/[lang]`, sponsor portal `/[lang]/sponsor/my`, staff dashboard `/admin`. **Has no database access**; every read and write goes through the API. |
| API | `apps/api` | Express 5 + TypeORM + PostgreSQL. Owns all data, authentication, permissions, validation, uploads, payments, exports and the notification worker. |
| Shared | `packages/shared` | Plain TypeScript used by both: content definitions (`resources.ts`), validation (zod), enums, permissions, countries, seed content. |

Key design rules (also in `CLAUDE.md`):

1. **The web app never touches the database.** `apps/web/src/lib/api.ts` is the only way it reaches data. Every rule — permissions, validation, auditing — is enforced in the API, so a rule cannot be bypassed from the browser.
2. **A new editable content type is defined once** in `packages/shared/src/resources.ts`; the dashboard forms, the API validation and the public reads are all built from it.
3. **Schema changes** are TypeORM migrations, listed in `apps/api/src/migrations/index.ts` and applied automatically when the API starts.
4. **Four locales on every public page**; no hard-coded UI text (typed dictionaries in `apps/web/src/i18n/dictionaries`).
5. **Mobile first**: most donors use low-end Android phones on 3G. The gold Donate button is visible on every screen.

### 2.1 Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16.5 (Cache Components, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4, `motion` (animation), `lucide-react` (icons), `next-intl`, TipTap (rich-text editor), `pdf-lib` |
| API | Node 22, Express 5, TypeORM 1.x, `pg`, zod 4, helmet, cors, multer, sharp (image processing), sanitize-html, nodemailer, exceljs, Cloudinary SDK |
| Database | PostgreSQL 16 |
| Tooling | pnpm 12 workspaces, tsx, esbuild, ESLint 10, Prettier |
| Hosting (recommended) | Vercel (web), Render (API + PostgreSQL + backup cron), Docker for any other host |
| External services | Paypack, Stripe, Cloudinary, SMTP provider, Africa's Talking (optional), Google OAuth (optional), S3-compatible backup bucket |

### 2.2 Repository layout

```
apps/web          Next.js frontend
  src/app/[region]/[lang]/(site)     public pages
  src/app/[region]/[lang]/(portal)   sponsor portal (/sponsor/my)
  src/app/admin                      staff dashboard (English UI)
  src/cms                            data readers (store.ts cached public reads, admin-store.ts dashboard reads)
  src/i18n                           dictionaries (en, fr, sw, rw) and review notes
  src/lib/api.ts                     the only gateway to the API
  src/proxy.ts                       region + language detection and routing
apps/api
  src/app.ts                         route mounting, security middleware
  src/modules/<area>                 routes + service per feature
  src/entities                       TypeORM entities (database tables)
  src/migrations                     schema history
  src/auth                           sessions, passwords, permission middleware, audit
  scripts                            seed.ts, backup.ts, build.mjs
  test                               automated tests (node:test, real PostgreSQL)
packages/shared/src                  resources, validation, enums, permissions, countries, donations config, seed
ops                                  backup.sh, restore-check.sh
docs                                 operations, deploy, payments, notifications, sponsorships, audit reports, handover
.github/workflows/ci.yml             continuous integration
render.yaml                          Render blueprint (API, database, backup cron)
```

### 2.3 Request flow

- **Public page:** browser → Next.js (prerendered, cached by tag) → on cache miss, `cms/store.ts` → API `GET /api/v1/content/:type` → PostgreSQL. Publishing in the dashboard revalidates the cache tags, so visitors see changes immediately.
- **Dashboard action:** browser → Next.js server action → API `/api/v1/admin/...` with the staff **Bearer token** (kept in an httpOnly cookie, `cmp_admin_session`, never readable by page scripts) and the shared `x-internal-key`. The API checks the session, the role's permission, validates with zod, writes, and records an audit row.
- **Sponsor portal:** same pattern with a separate sponsor session token and cookie; a sponsor can only read rows tied to their own verified email.
- **Payments:** the donation form posts to the API (via a Next server action); the API talks to Paypack/Stripe, receives their webhooks directly, and never trusts a webhook body without re-checking the status with the provider.

### 2.4 Regions and languages

- Languages: `en`, `fr`, `sw`, `rw` (`packages/shared/src/locales.ts`). English is required for every content item and is the fallback for missing translations.
- Regions: visitors in Rwanda see **Comfort My People Ministry**; everyone else sees **Comfort My People International**. Only names, logo wording and titles change; donations, currency, payments and receipts are identical. `src/proxy.ts` picks the region from a saved choice (`cmp_region` cookie) → cached country (`cmp_geo`) → host country header (`x-vercel-ip-country` or `cf-ipcountry`) → International. See `docs/regional-branding.md`.

## 3. Data model

PostgreSQL schema, 34 tables, created and evolved by TypeORM migrations. Money is stored in **integer minor units** (USD cents, whole RWF) with an explicit currency column.

| Area | Tables | What they hold |
| --- | --- | --- |
| Content | `content_entries`, `media`, `settings`, `project_categories` | All editable website content (one row per item, localised fields stored as JSON per language), media library records, site settings and page texts, project categories |
| Staff & security | `users`, `sessions`, `audit_logs` | Staff accounts (scrypt password hashes), sessions (stored as SHA-256 of the token), audit trail |
| Inbox | `contact_messages`, `newsletter_subscribers`, `newsletter_campaigns` | Contact form, newsletter sign-ups and sent campaigns |
| Giving | `donors`, `donations`, `donation_events`, `notifications` (outbox), `stripe_events` | Donor profiles, every gift with status and history, queued emails/SMS, processed Stripe webhook ids |
| In-kind | `gifts`, `gift_events`, `gift_distributions` | Goods offered, their approval path and distributions |
| Sponsorship | `students`, `student_updates`, `student_documents`, `progress_reports`, `allocations`, `sponsor_accounts`, `sponsor_tokens`, `sponsorships`, `child_messages` | Children's profiles, updates, private documents, school reports, fund allocations, sponsor portal accounts, single-use sign-in tokens, sponsor↔child agreements, sponsor letters |
| Finance | `settlements`, `settlement_items` | Bank payouts and their matched lines |
| Notifications | `staff_notifications`, `sponsor_notifications`, `notification_preferences`, `notification_templates` | In-app bells, per-person preferences, editable email/SMS templates |
| System | `migrations` | Which migrations have run |

Important rules in the data model:

- A **donation** moves `pending → succeeded | failed | cancelled`, and `succeeded → reversed` only by staff after a refund at the provider. Pending, failed, cancelled and reversed gifts are never counted as revenue.
- Every confirmed gift receives a sequential receipt number (`R-000123`) and a reference such as `CMP-261221-7GPWQ`.
- A **sponsorship** (`pending`, `active`, `paused`, `completed`, `cancelled`, `archived`) links one sponsor profile to one child. A partial unique index allows only one live agreement per sponsor and child.
- Sponsors and children are **never deleted**, only archived, so financial history stays intact.
- Gifts to "Sponsor a student" with no specific child join the general sponsorship fund; staff allocate from it to children, never beyond the balance.
- Sponsorship money is tracked in USD; RWF is converted at one rate (`RWF_PER_USD`, currently 1,400, in `packages/shared/src/sponsorship.ts`). **Decision pending with the Ministry** — see the handover register.

Migrations live in `apps/api/src/migrations` (the latest at hand-over is `MediaVideo1797600000000`). Never edit a migration that has run in production; add a new one.

## 4. Roles and permissions

Permissions are defined in `packages/shared/src/permissions.ts` and checked on the server for every request.

| Permission | Administrator | Content editor | Finance | Read only |
| --- | :-: | :-: | :-: | :-: |
| `content:read` | ✔ | ✔ | ✔ | ✔ |
| `content:write`, `media:write` | ✔ | ✔ | | |
| `inbox:read`, `inbox:write` (messages, newsletter) | ✔ | ✔ | | |
| `sponsorship:read` | ✔ | ✔ | ✔ | |
| `sponsorship:write` (children, sponsors, agreements) | ✔ | ✔ | | |
| `donations:read`, `donations:write` | ✔ | | ✔ | |
| `delivery:read` (notification delivery logs) | ✔ | | ✔ | |
| `delivery:write` (retry, edit templates) | ✔ | | | |
| `settings:write`, `users:manage`, `audit:read` | ✔ | | | |

## 5. Security

| Topic | How it is handled |
| --- | --- |
| Passwords | scrypt (N=2^15, r=8), 16-byte salt, NFKC normalised; minimum 10 characters |
| Sessions | Random token; only its SHA-256 is stored; staff sessions last 7 days; deactivating an account invalidates sessions at once |
| Brute force | 5 failed sign-ins lock an email for 15 minutes (counted from the audit log); rate limits on public forms (contact 5/10 min, donations 10/10 min, gifts 5/10 min, newsletter 5/10 min, sponsor sign-in 10/10 min, sponsor password 5/15 min) |
| Server-to-server | The API requires `x-internal-key` on website-only routes. Set the same random value in the web and API environments. |
| Transport & headers | HTTPS (set by the host), helmet security headers, strict CORS (`CORS_ORIGINS`), `trust proxy` for correct client IPs |
| Input | zod validation on every write; rich text sanitised (`sanitize-html`); uploads type- and size-checked, video magic bytes verified, image EXIF/location removed |
| Payments | Card data never reaches the site (Stripe Checkout). Webhooks are signature-checked (Stripe: timestamp tolerance 5 min; Paypack: HMAC-SHA256 of raw body) and the status is re-fetched from the provider. Duplicate webhooks never double-count. |
| Children's data | Public page shows first name only and only after recorded guardian consent; family details, school reports and documents are staff-only; each document download is audit-logged; emails and SMS never contain a child's name or photo (except the "letter delivered" email) |
| Audit | Sign-ins, failed sign-ins, content changes, donation status changes, allocations, imports, exports, document downloads, sponsor invitations |
| Secrets | Only in the host's environment settings, never in git. Rotate `INTERNAL_API_KEY` and `DONATION_SECRET` if anyone with access leaves (rotating `DONATION_SECRET` invalidates old receipt links). |

Two independent audits are kept in `docs/audit/` (launch audit 8 Dec 2026; requirements and security report 14 Dec 2026).

## 6. Main subsystems

### 6.1 Content management

Eight content types (news, events, programmes, campaigns, testimonials, team, gallery, partners) are declared in `packages/shared/src/resources.ts`. Each field has a kind (`localized`, `image`, `video`, `date`, `select`, …) that drives the dashboard form, API validation and the public view. Drafts are hidden; published items appear immediately. Page texts and site settings are stored in `settings`.

### 6.2 Donations

![Donation flow](pdf-build/diagrams/donation-flow.svg)

- Currencies: RWF and USD; preset amounts and limits in `packages/shared/src/donations/config.ts`. Mobile money is RWF; card is RWF or USD; monthly giving is card only (Stripe subscriptions).
- Purposes: general, student, project, emergency, campaign.
- Mobile money outside Rwanda (Uganda, Kenya, Tanzania, Zambia, Ghana, DR Congo, Malawi) uses the direct MTN/Airtel adapters and stays off until `MOMO_COUNTRIES` and `MOMO_USD_RATES` are set.
- A **payment simulator** (`PAYMENTS_SIMULATOR=1`, refused when `NODE_ENV=production`) approves a gift about 6 seconds after it starts; phone numbers ending in 9 fail. Use it for demos and tests only.
- Unapproved mobile-money requests are marked failed after `PENDING_EXPIRY_MINUTES` (default 30).
- Stripe recurring invoices create one donation per invoice (idempotent); failed renewals alert staff and the sponsor but leave the sponsorship active.
- Details: `docs/payments-and-sms.md`, `docs/donations.md`.

### 6.3 Sponsorship

Children (imported from Excel or added one by one) are published only with guardian consent. A guest gift to a child creates a pending agreement that the confirmed payment activates. Sponsors may register with email + password or Google, can be invited by staff through a 30-minute single-use link, and may write up to 5 letters a day; staff read each letter, pass it on and mark it delivered. Details: `docs/sponsorships.md`.

### 6.4 Notifications

One system for staff bells, sponsor bells, email and SMS. Events and recipients are catalogued in `packages/shared/src/notifications.ts`. Emails/SMS go through a database **outbox** processed by a worker every 30 seconds with exponential retries (1, 2, 4, 8, 16 min; 6 attempts, then a dead letter that admins can retry). A monitor alerts administrators about backlog, dead letters, missing SMTP and a silent worker. Bells update in real time using server-sent events. Details: `docs/notifications.md`. **Single API instance only** (see §9).

### 6.5 Reporting and reconciliation

Reports give totals per currency, monthly trend, channel, purpose, campaign, top donors, per child and in-kind gifts, with CSV and print/PDF. Reconciliation: Finance records each Paypack/Stripe payout with a statement CSV (`reference,amount,fee`); every line is **Matched**, **Amount differs** or **No matching gift**, and a "collected but not yet settled" list shows gifts still waiting for a payout.

### 6.6 Media

Uploads go to **Cloudinary** (without `CLOUDINARY_URL` they are written to `UPLOAD_DIR` on disk — development only). Images are resized and stripped of location data with `sharp`. Videos (MP4/WebM) are uploaded through signed direct uploads.

## 7. Configuration reference

All configuration is by environment variables. Names only here — values live in the hosting provider. The full commented list is `apps/api/.env.example` and `apps/web/.env.example`.

### 7.1 API (`apps/api`)

| Variable | Required | Meaning |
| --- | :-: | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `PORT` | | Listen port (default 4000) |
| `CORS_ORIGINS` | yes | Website origin(s) allowed to call the API, comma-separated |
| `SITE_URL` | yes | Public website URL (receipt links, card return, sponsor emails) |
| `API_PUBLIC_URL` | yes | Public API URL (webhooks, local media links) |
| `INTERNAL_API_KEY` | yes | Shared secret; same value as in the web app |
| `DONATION_SECRET` | yes | Signs donation status and receipt links |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first run | Creates the first administrator when the seed runs and no staff exists |
| `CLOUDINARY_URL` | yes (prod) | Image/video storage |
| `PAYPACK_CLIENT_ID`, `PAYPACK_CLIENT_SECRET`, `PAYPACK_WEBHOOK_SECRET`, `PAYPACK_MODE` | for mobile money | `development` marks gifts as tests; `production` moves real money |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | for cards | `sk_test_…` until launch |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` (or `SMTP_URL`), `MAIL_FROM` | for email | Receipts, sponsor sign-in links, notifications. Without them, development saves `.eml` files in `MAIL_PREVIEW_DIR` |
| `AT_USERNAME`, `AT_API_KEY`, `SMS_SENDER_ID` | optional | Receipt SMS (Africa's Talking) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | "Continue with Google" for sponsors |
| `MOMO_COUNTRIES`, `MOMO_USD_RATES`, `MTN_MOMO_*`, `AIRTEL_*` | optional | Mobile money outside Rwanda |
| `BACKUP_S3_ENDPOINT`, `BACKUP_S3_REGION`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY` | for backups | Off-site dump destination |
| `PAYMENTS_SIMULATOR`, `SMS_SIMULATOR` | dev only | Fake payments/SMS — **never set in production** |
| `PENDING_EXPIRY_MINUTES` | | Default 30 |
| `RUN_MIGRATIONS` | | `1` (default) applies pending migrations on start; `0` skips |

### 7.2 Website (`apps/web`)

| Variable | Meaning |
| --- | --- |
| `API_URL` | Where the API runs. Without it the site serves built-in sample content and the dashboard shows setup instructions |
| `INTERNAL_API_KEY` | Same value as the API's |
| `SITE_URL` | Optional on Vercel (it reads `VERCEL_PROJECT_PRODUCTION_URL`); set it to override or on other hosts |

## 8. Testing and quality

- `pnpm typecheck` — TypeScript across all packages.
- `pnpm lint` — ESLint on the web app.
- `pnpm test` — 28 API test files run with `node:test` against a **real PostgreSQL test database** (`TEST_DATABASE_URL`): authentication, permissions, donations and webhooks, Stripe subscriptions, reconciliation, sponsorship, notifications, rate limits, uploads, imports, backups.
- `.github/workflows/ci.yml` runs all of the above plus both production builds on every push and pull request. **Deploy only when CI is green.**

## 9. Known limitations and technical notes

1. **Single API instance.** Real-time notifications keep their subscribers in memory. To run several API instances, replace `publish()` in `apps/api/src/modules/notifications/hub.ts` with PostgreSQL `LISTEN/NOTIFY`.
2. **Stripe subscriptions created before the recurring-billing release** carry no metadata and cannot be matched automatically until their next Checkout-linked event.
3. **Exchange rate** for sponsorship USD/RWF reporting is a constant in code until the Ministry confirms a rate (can move to Settings).
4. **Dashboard is English-only** by design; content inside it is edited in all four languages.
5. **Legal pages** (privacy, terms, refund policy) exist in English only; French, Kiswahili and Kinyarwanda versions are still to be written and the text needs legal review.
6. **Translations** of French, Kiswahili and Kinyarwanda need native-speaker review (`apps/web/src/i18n/review.md`).
7. This Next.js version differs from older ones: read `apps/web/node_modules/next/dist/docs/` before using an API you are unsure of.

## 10. Where to find more

| Topic | Document |
| --- | --- |
| Install and deploy | Volume 3 — Installation, Deployment and Operations |
| Daily use | Volume 2 — User Manual |
| API endpoints | Volume 5 — API Reference |
| Accounts, access, open items, sign-off | Volume 4 — Handover Register |
| Payments setup | `docs/payments-and-sms.md` |
| Notifications | `docs/notifications.md` |
| Sponsorship model | `docs/sponsorships.md` |
| Backups and restore | `docs/operations.md` |
| Audits | `docs/audit/` |
