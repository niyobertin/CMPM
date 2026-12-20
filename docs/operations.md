# Operations runbook

How to run, back up and restore the CMP Ministries platform. Commands are run from the repo root.

## What runs where

| Part | What it is | Data it holds |
| --- | --- | --- |
| `apps/web` | Next.js website + dashboard | Nothing (reads everything from the API) |
| `apps/api` | Express + TypeORM API | PostgreSQL database (all records) |
| PostgreSQL | Database | Content, donations, donors, gifts, children, documents, audit log |
| Cloudinary | Image storage | Photos uploaded in the dashboard (media library, children's photos) |

Health check: `GET <API>/health` returns `{"status":"ok","database":"up"}`. Point uptime monitoring at it
(e.g. UptimeRobot every 5 minutes) and at the website home page.

## Backups (CMPM-20)

**What to back up:** the PostgreSQL database. It also holds the children's private documents.
Cloudinary keeps its own copies of images; also enable Cloudinary's backup option in its settings.

**On Render (the default deploy):** the `cmp-backup` cron in `render.yaml` runs `node dist/backup.js` at
02:00 Kigali time. It dumps the database and uploads it to an S3-compatible bucket (Cloudflare R2,
Backblaze B2 or AWS S3) set by the `BACKUP_S3_*` variables in the Render dashboard; the object carries its
SHA-256 as `x-amz-meta-sha256`. Without those variables the run fails on purpose, so Render shows it.
Set a lifecycle rule on the bucket to delete copies after 30 days, and use a key that can only write there.
Run it by hand once after setup (Render → cmp-backup → Trigger run) and restore that copy with the check below.

**On your own server** (cron, 02:00 Kigali time):

```bash
0 0 * * * cd /srv/cmpm && DATABASE_URL=postgres://... BACKUP_DIR=/var/backups/cmp KEEP_DAYS=30 ./ops/backup.sh >> /var/log/cmp-backup.log 2>&1
```

- Writes `cmp-YYYYMMDD-HHMMSS.dump` (compressed, custom format) and a `.sha256` checksum.
- Keeps 30 days; older backups made by the script are removed.
- **Copy the folder off the server every day** (S3, Backblaze, Google Drive via rclone). A backup on
  the same disk as the database does not survive a server loss.
- A managed database (Neon, Supabase, Render, RDS) also has point-in-time recovery; keep the daily
  dumps anyway so a copy exists outside the provider.

## Restore check (monthly, and after any change to the backup setup)

```bash
./ops/restore-check.sh /var/backups/cmp/cmp-20261208-020000.dump
```

It verifies the checksum, restores into a **new temporary database**, prints row counts and the
latest migration, then removes the temporary database. It never touches the live database.
Record the date and result in the maintenance log.

## Restoring for real (disaster recovery)

1. Stop the API (so nothing writes during the restore).
2. Create an empty database and restore into it:
   ```bash
   createdb cmpm_restored
   pg_restore --no-owner --no-privileges --exit-on-error --dbname=cmpm_restored /path/to/cmp-....dump
   ```
3. Point `DATABASE_URL` at it and start the API. It applies any newer migrations on start (only the ones not yet recorded; existing data is untouched).
4. Check `/health`, sign in to the dashboard, open Donations and Children.
5. Keep the old database until the Ministry confirms everything looks right.

## Deploying an update

1. `pnpm install && pnpm typecheck && pnpm lint && pnpm build`
2. Take a backup (`./ops/backup.sh`).
3. Deploy the API; migrations run automatically on start (set `RUN_MIGRATIONS=0` to skip, or run `pnpm db:migrate`) — they are listed
   in `apps/api/src/migrations/index.ts` and run in order.
4. Deploy the website.
5. **Rollback:** redeploy the previous version. If a migration must be undone,
   `pnpm --filter api migration:revert` reverts the last one; otherwise restore the backup from step 2.

For the unified sponsors/sponsorships release, see `docs/sponsorships.md` for the data-model changes,
non-destructive migration validation queries, reconciliation checks and rollback steps. The migration
runs automatically on API start like the others; it only adds tables/columns and links existing guest
donors/accounts by email without deleting or rewriting financial rows.

## Secrets

Kept only in the hosting provider's environment settings, never in git:
`DATABASE_URL`, `INTERNAL_API_KEY` (same value in web and API), `DONATION_SECRET`, `CLOUDINARY_URL`,
`PAYPACK_*`, `AT_*`, `ADMIN_PASSWORD` (first run only). Rotate `INTERNAL_API_KEY` and `DONATION_SECRET`
if anyone with access leaves (rotating `DONATION_SECRET` invalidates old receipt links).

## Access control and audit (CMPM-20)

- Roles: Administrator, Content editor, Finance, Read only (see Dashboard → Staff accounts).
- Every page and API call checks permissions on the server.
- The audit log (Dashboard → Audit log) records sign-ins, failed sign-ins, content changes, donation
  status changes, allocations, imports, exports and document downloads.
- 5 failed sign-ins lock an email for 15 minutes. Deactivating an account signs it out everywhere.
