# Sponsors and sponsorship agreements

How the unified sponsor directory, sponsorship agreements, guest gifts and portal linking fit
together. Commands are run from the repo root.

## Data model

| Table | Purpose |
| --- | --- |
| `donors` | Canonical sponsor profile for both guests and registered sponsors. Added columns: `is_sponsor`, `sponsor_account_id` (unique when set), `country`, `archived_at`, `notes`. |
| `sponsor_accounts` | Portal sign-in account (email + password or Google). Added `active` and `archived_at`; deactivated/archived accounts cannot sign in or use an existing portal session. |
| `sponsorships` | One agreement between a sponsor profile and a child: unique `reference`, `donor_id`, `student_id`, `amount_minor` (integer minor units), `currency` (`USD` cents or `RWF` whole francs), `frequency` (`monthly`/`once`), lifecycle `status` (`pending`, `active`, `paused`, `completed`, `cancelled`, `archived`), dates, notes and `created_by`. A partial unique index allows only one live agreement (`pending`/`active`/`paused`) per sponsor + child; archived/cancelled history may accumulate. |
| `donations.sponsorship_id` | Links a gift to the agreement it pays. Existing child gifts are backfilled. Pending, failed, abandoned, cancelled and reversed gifts are never counted in revenue or paid totals. |

Every portal account is mirrored to a donor profile (and an existing guest donor with the same email
is linked instead of duplicated) by the migration and by `ensureSponsorDonor` at runtime.

## Admin pages and API

- `/admin/sponsors` — unified directory of registered and guest sponsors, summary cards, tabs,
  server-side search/filter/sort/pagination, CSV export, add/edit, invite, deactivate/activate and
  archive/restore. `/admin/sponsors/[id]` shows overview, sponsored children, payments, letters and
  activity.
- `/admin/sponsorships` — separate agreements list with stats, search/filter/sort/pagination, CSV
  export, create/edit, pause/activate and archive. `/admin/sponsorships/[id]` shows the agreement and
  its payments.
- Dashboard and Reports show sponsor/sponsorship metrics separately from donation cash totals.
  Confirmed sponsorship gifts are already included once in Donations; the sponsorship breakdown is
  never added on top. USD and RWF are always reported separately.
- Sidebar: `CONTENT`, `SPONSORSHIP` (Children, Sponsors, Sponsorships, Letters), `GIVING`
  (Donations, In-kind gifts, Reports), `COMMUNICATION`, `ADMINISTRATION`. Reconciliation is not in the
  sidebar; its route and API remain unchanged.

API (all `/api/v1/admin`, staff session + permission required):

| Endpoint | Permission | Notes |
| --- | --- | --- |
| `GET /sponsors` | `sponsorship:read` | With no query parameters returns the legacy account array; with any query (web always sends `?page=1`) returns `{ sponsors, total, page, pageSize, stats }`. |
| `GET /sponsors.csv` | `sponsorship:read` | Filtered export; USD/RWF columns separate; export is audited. |
| `GET /sponsors/:id` | `sponsorship:read` | Accepts donor profile id or portal account id. |
| `POST /sponsors`, `PATCH /sponsors/:id`, `DELETE /sponsors/:id` | `sponsorship:write` | Create guest, edit, activate/deactivate, archive/restore. Sponsors are never deleted so financial history stays intact. |
| `POST /sponsors/:id/invite` | `sponsorship:write` | Emails a single-use 30-minute link; rate limited. |
| `GET /sponsorships`, `GET /sponsorships/:id`, `GET /sponsorships.csv` | `sponsorship:read` | Filters: `q`, `status`, `paymentStatus`, `frequency`, `currency`, `sort`, `page`, `pageSize`. |
| `POST /sponsorships`, `PATCH /sponsorships/:id`, `DELETE /sponsorships/:id` | `sponsorship:write` | Duplicate live agreement is rejected. Delete archives; history is kept. |

## Guest gifts and conversion

1. A gift to a child creates/reuses the donor profile (`is_sponsor = true`) and creates or reuses a
   `pending` sponsorship inside the donation transaction.
2. Confirmation through any existing provider/webhook path calls `activateSponsorshipOnDonation`
   once in the same transaction as the donation status change. Duplicate webhooks are ignored. Failed,
   abandoned or pending attempts remain visible in admin but are excluded from paid totals and
   revenue reports.
3. Admin **Invite** sends a `link` token to the sponsor's email. Opening the emailed link consumes the
   single-use token through `/sponsor/session` (or `/sponsor/link`), verifies the account, links the
   existing guest donor by email without creating a duplicate, starts a portal session and writes a
   `link` audit-log entry. Replaying or using an expired token is refused.

## Migration, validation, backup and rollback

Migration: `apps/api/src/migrations/1797400000000-Sponsorships.ts` (listed in `migrations/index.ts`).
It is repeatable and non-destructive: `IF NOT EXISTS` columns/table/indexes, guarded constraints,
email-based linking, and a backfill that creates one historical sponsorship per donor/child pair and
links existing child donations.

Before deploying:

1. Run `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
2. Take a backup with `./ops/backup.sh` (or the Render `cmp-backup` job) and verify the checksum.
3. Apply the migration: `pnpm db:migrate` (or let the API run it on start).

Validation after migrating:

```sql
-- Every portal account has exactly one donor profile.
SELECT count(*) FROM sponsor_accounts a
WHERE NOT EXISTS (SELECT 1 FROM donors d WHERE d.sponsor_account_id = a.id);

-- No duplicate live agreements per sponsor and child.
SELECT donor_id, student_id, count(*) FROM sponsorships
WHERE status IN ('pending', 'active', 'paused')
GROUP BY 1, 2 HAVING count(*) > 1;

-- Existing child gifts were linked.
SELECT count(*) FROM donations WHERE student_id IS NOT NULL AND sponsorship_id IS NULL;

-- Cash totals are unchanged (sponsorship reporting never adds to them).
SELECT currency, sum(amount_minor) FROM donations WHERE status = 'succeeded' GROUP BY 1 ORDER BY 1;
```

Reconciliation check with finance: compare the pre-migration confirmed donation totals per currency
with the query above, and confirm the count of historical sponsorships equals the number of distinct
donor/child pairs with child gifts. Pending/failed gifts must not appear in paid totals.

Rollback options:

1. **Preferred:** restore the pre-deploy backup following `docs/operations.md` (disaster recovery).
2. **Migration revert (before new sponsorship data is relied on):** `pnpm --filter api migration:revert`
   runs `down()`: it drops `sponsorships`, `donations.sponsorship_id` and the new donor/account columns
   while leaving existing donors, donations and accounts untouched. Re-running the migration rebuilds
   the links from the existing data.
3. After a rollback, redeploy the previous API/web version and confirm `/health`, Donations and
   Reports totals.

## Tests

- `apps/api/test/sponsorships-admin.test.ts` — guest/registered unified directory, guest gift → pending
  → active, duplicate confirmation/webhook, pending/failed excluded, multi-child, currencies separate,
  duplicate guard, CRUD/archive, secure link single-use/expiry/audit/no duplicate, search/filter/sort/
  pagination/export, RBAC, dashboard/report metrics without double counting.
- `apps/api/test/sponsorship-migration.test.ts` — backfill on existing data, case-insensitive account
  linking, repeatable migration, rollback and re-apply.
