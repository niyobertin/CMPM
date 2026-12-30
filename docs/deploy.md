# Deploying (CMPM-21)

The website (`apps/web`) and the API (`apps/api`) deploy separately. Recommended:
**Vercel** for the website, **Render** for the API + PostgreSQL (blueprint in `render.yaml`).
Any Docker host works for the API (`apps/api/Dockerfile`).

## 1. API and database (Render)

1. Render → *New* → *Blueprint* → connect the GitHub repo. It reads `render.yaml` and creates
   `cmp-db` (PostgreSQL 16), `cmp-api` (Docker) and `cmp-backup` (nightly dump).
2. Fill the secret values in the dashboard: `CORS_ORIGINS` (the website URL), `SITE_URL`,
   `API_PUBLIC_URL`, `CLOUDINARY_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` (or one `SMTP_URL`), `MAIL_FROM`, `PAYPACK_*`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
   `INTERNAL_API_KEY` and `DONATION_SECRET` are generated — copy `INTERNAL_API_KEY` for step 2.
3. The first deploy creates the tables, and every later deploy adds anything new: the API runs pending migrations on start, never touching existing data (`RUN_MIGRATIONS=0` turns this off). Then load the starting content and the
   first administrator once, from a developer machine, using the database's *External* connection string
   from Render: `DATABASE_URL=<external connection string> ADMIN_EMAIL=... ADMIN_PASSWORD=... pnpm db:seed`.
4. Check `https://<api>/health` → `{"status":"ok","database":"up"}`.

## 2. Website (Vercel)

1. Vercel → *Add New Project* → import the repo → **Root Directory `apps/web`**.
2. Environment variables: `API_URL=https://<api>`, `INTERNAL_API_KEY=<same as the API>`,
   `ENABLE_EXPERIMENTAL_COREPACK=1`.
3. Deploy. Open `/en`, `/admin` (sign in with the admin account) and `/en/donate`.

## Website on Dokploy (instead of Vercel)

Do not use Nixpacks: it builds with Node 18, which cannot run this repo's pnpm or Next.js.

1. *Build Type* → **Dockerfile**; *Dockerfile Path* `apps/web/Dockerfile`; *Docker Context Path* `.`.
2. *Environment*: `API_URL=https://<api>`, `INTERNAL_API_KEY=<same as the API>`, `SITE_URL=https://<website>`.
3. Add the same three under *Build-time Arguments*, so pages are prerendered with real content.
4. *Domains* → container port `3000`.

## Google sign-in (sponsor accounts)

Google Cloud console → *APIs & Services* → *Credentials* → *Create OAuth client ID* (Web application).
Authorised redirect URI: `https://<website>/api/sponsor/google/callback` (add the staging URL too).
Put the client ID and secret on the **API** (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`); the website needs nothing.
Without them the "Continue with Google" button explains that Google sign-in is not available yet.

## 3. Domain and TLS

- Website: add `comfortmypeople.org` (the main address, see [seo.md](seo.md)) and `www` in your hosting → follow its DNS records (A/CNAME).
- API: add `api.comfortmypeopleglobal.com` in Render → CNAME to the Render host.
- TLS certificates are issued automatically by both. Update `SITE_URL`, `API_PUBLIC_URL`,
  `CORS_ORIGINS` and the Paypack webhook URL to the final domains.

## 4. After go-live

- Uptime monitoring on `https://<api>/health` and the home page (e.g. UptimeRobot, 5 minutes).
- Backups: the `cmp-backup` cron proves a dump works nightly; also keep Render's database backups and
  copy a dump off-site weekly (see `docs/operations.md`). Run `ops/restore-check.sh` monthly.
- Switch `PAYPACK_MODE` to `production` and the Paypack webhook to Production mode once the Ministry
  confirms live payments.

## CI

`.github/workflows/ci.yml` runs on every push: typecheck, lint, API tests (against a PostgreSQL service)
and both production builds. Deploy only when it is green.

## Site address (sitemap, canonical links, card returns)
- **Web (Vercel):** nothing to set. The site reads Vercel's production domain automatically (`VERCEL_PROJECT_PRODUCTION_URL`). Set `SITE_URL` only to override it, for example when the custom domain goes live.
- **API (Render):** set `SITE_URL` and `CORS_ORIGINS` to the same public website address (for example `https://comfortmypeople.vercel.app`). Card donors are sent back to `SITE_URL` after paying. If it is wrong, the API logs a `WARNING: SITE_URL ...` line at startup.

## Search engines
Ownership tags, staging `noindex`, the sitemap and the post-deploy check are in [seo.md](seo.md).
