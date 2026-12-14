# CMP platform: requirements, test and security report

Date: 14 December 2026 · Version tested: `main` at `79850c1` (local) and the live site `https://comfortmypeople.vercel.app`
Scope: the 22 items in Jira project CMPM, the full automated test run, a security review of code, dependencies and the live site.
Not done: no gift was made on the live site, no real payment provider was contacted, no penetration test with attack tooling.

## 1. Summary

| Area | Result |
| --- | --- |
| Automated API tests | **96 of 96 pass** (21 suites, ~62 s) |
| Type checks (API and web) | Clean |
| Lint | Clean |
| Production build (web, both regions prerendered) | Passes |
| Live site | Running the latest version; all 15 public pages return 200 |
| Security | No critical findings. **1 high (dependency), 2 medium, 4 low.** Details in section 4. |
| Jira | 10 items fully met in the system, 8 built and waiting on outside parties, 2 are epics, 2 not built by decision or not started |

The system is in good shape on the build side. The remaining risks are configuration on the live hosts (Render and Vercel) and outside dependencies (payment merchant accounts, email DNS), not code defects.

## 2. Jira requirements against the system

Status columns: **Jira** is the current Jira status. **System** is what I verified.

| Item | Jira | System | Evidence and what is left |
| --- | --- | --- | --- |
| CMPM-3 Public website | Done | **Met** | All pages return 200 live (Home, About, Programmes, Impact, Events, News, Gallery, Testimonials, Donate, Sponsor, Contact, Privacy, Terms, Refund, Search). Contact form and Donate flow work. Four languages are built but the site runs English only by your decision (`englishOnly` switch). |
| CMPM-4 Donation requirements | Done | **Met** | `docs/donations.md` lists settings, provider owners and open decisions. |
| CMPM-5 Donation form | Done | **Met** | One-time, monthly (card only), anonymous, organisation, campaign and sponsorship gifts record a reference, amount, purpose and preferences. Covered by `donations.test.ts`. |
| CMPM-6 Existing card gateway | In Progress | **Built, live check pending** | Stripe adapter, signed webhook, repeat confirmations do not duplicate (`stripe.test.ts`, 7 tests). Not verified with a real Stripe session on live. |
| CMPM-7 MTN Mobile Money | In Progress | **Built, blocked** | Handled through Paypack. Pending, success, failure and late confirmation tested with the simulator. Needs Paypack credentials and merchant activation. |
| CMPM-8 Airtel Money | In Progress | **Built, blocked** | Same as MTN. |
| CMPM-9 Donor records and receipts | In Progress | **Largely met** | Receipt numbers, donor history, one email and SMS queued per confirmation, staff see pending, failed, cancelled and reversed states. Email delivery needs the live SMTP settings (CMPM-17). |
| CMPM-10 In-kind gifts | Done | **Met** | Received, distributed and remaining quantities; over-distribution refused (`donations.test.ts`). |
| CMPM-11 Dashboard and reports | Done | **Met** | Reports by period, channel, purpose, donor, campaign, beneficiary; Excel (CSV) export and Print/PDF; estimated gift values kept separate from cash. Test gifts are excluded from totals and now flagged on the dashboard. |
| CMPM-12 Settlement reconciliation | Done | **Met** | Matched, mismatched and unknown lines (`reconciliation.test.ts`). |
| CMPM-13 Translate, test, deploy | In Progress | **Partly met** | All four dictionaries exist, including the newest strings. Site is English only. Written acceptance of the translations is not recorded. |
| CMPM-14 CMS | Done | **Met** | Role-gated content editing in four languages, draft and publish. New: campaign start date and emergency flag. |
| CMPM-15 Sponsorship | Done | **Met** | Students, sponsors, allocations and funding (`sponsorship.test.ts`, `sponsor-portal.test.ts`). |
| CMPM-16 Social and newsletters | In Progress | **Partly met** | Newsletter signup and share links work. The Facebook, YouTube and Instagram addresses in `config/site.ts` are empty, so no social links show. |
| CMPM-17 Work email | To Do | **Not started (outside)** | App sends mail by SMTP when configured. Mailboxes and SPF, DKIM, DMARC are a domain task. |
| CMPM-18 Bulk SMS and sender ID | To Do | **Not built, by decision** | Bulk SMS was removed from the platform and handled outside. Receipt SMS stays optional. |
| CMPM-19 Google Maps and Business Profile | In Progress | **Partly met** | Contact page has the embedded map and Get directions. Business Profile verification is an outside task. |
| CMPM-20 Access, audit, backups | In Progress | **Met in code, demo pending** | Permission matrix tested for all 4 roles on 14 pages. Audit log records sensitive actions (password values are never logged). Backup and restore scripts and `backup.test.ts` exist. A restore demonstration on the live database is still to do. |
| CMPM-21 Domain, hosting, maintenance | In Progress | **Partly met** | Live on Vercel and Render with a health endpoint. The custom domain is not connected. Two live settings are wrong (see findings S2 and S3). |
| CMPM-22 Test, train, hand over | In Progress | **Partly met** | Handover guides and a verification checklist exist. This report covers the automated part. Training and written acceptance are pending. |
| CMPM-1, CMPM-2 Epics | To Do | n/a | Close when their items and the written acceptance are done. |

Added beyond Jira during this work: regional branding (Rwanda Ministry or International), Campaigns menu with five groups, staff profile editing, staff editing by administrators, test-gift note on the dashboard, migrations on API start.

## 3. Test results

| Check | Command | Result |
| --- | --- | --- |
| API tests | `pnpm test` in `apps/api` | 96 pass, 0 fail, 0 skipped |
| API types | `tsc --noEmit` | clean |
| Web types | `tsc --noEmit` | clean |
| Lint | `pnpm lint` | clean |
| Web production build | `pnpm build` | passes; both `/rwanda/...` and `/international/...` pages prerendered |
| Live smoke test | 15 public pages, 5 campaign pages | all 200; `/campaigns/nonsense` is a proper 404 |
| Region behaviour live | cookies and detection | Rwanda detected from my connection; saved choice beats detection both ways; internal `/rwanda/...` path redirects away |

Test areas: sign-in and lockout, role permissions (4 roles × 14 pages), donations and lifecycle, Stripe, expiry, reconciliation, sponsorship and portal, rate limits, backups, region and campaign rules, staff and profile editing.

Not covered by automation: real Stripe, Paypack, SMTP and SMS providers; browser end-to-end on a real phone; load testing.

## 4. Security review

### What is in good shape
- Passwords hashed with scrypt, constant-time comparison, minimum 10 characters.
- Sessions are server-side, stored as hashes, in httpOnly cookies, `secure` in production, `sameSite=lax`.
- Sign-in lockout (5 failures in 15 minutes per email) and rate limits on contact, donations, gifts, newsletter, sponsor sign-in and password routes.
- Permissions enforced on the server for every admin route (tested per role). Unauthenticated admin API calls return 401, a bad token 401.
- Stripe and Paypack webhooks verify signatures on the raw body.
- Editor HTML is sanitised on the server (allow-list of tags, only http, https, mailto, tel links). Uploaded images are re-encoded with sharp, which also strips location data.
- API has helmet headers and restricted CORS (no access header for a foreign origin). Error messages do not leak internals.
- Live site: HSTS, `nosniff`, referrer and permissions policies, `frame-ancestors 'none'` and `X-Frame-Options: DENY` on the admin. The admin redirects to sign-in without a cookie. `/.env`, `/.git/config` and admin API paths return 404.
- No secrets in git: no `.env` or key files are tracked and a pattern scan found only a documented example key in a test.
- Search and slug inputs with quote and script characters are handled safely (no reflection, no errors).

### Findings

| ID | Severity | Finding | Recommended fix |
| --- | --- | --- | --- |
| S1 | **High** (low real exposure) | Dependency `unzipper` (zip path bypass), plus `uuid` and `glob` (moderate), all inside `exceljs`, which reads the staff-uploaded student import. The import reads in memory and is staff-only, so exploitation is unlikely. | Add pnpm overrides for `unzipper >= 0.12.5`, `uuid >= 11.1.1`, `glob >= 14.0.6`, rerun the tests, redeploy. |
| S2 | **Medium** | The API's `SITE_URL` (and `CORS_ORIGINS`) on Render pointed to `comfortmypeopleglobal.vercel.app`, which does not exist. The live site is `comfortmypeople.vercel.app`. Card donors can land on a dead page after paying. | Set both to `https://comfortmypeople.vercel.app` on Render and redeploy the API. |
| S3 | **Medium** | `config/site.ts` sets the site URL to `comfortmypeopleglobal.com`, the old WordPress site. The live sitemap and `robots.txt` list that domain, and canonical and share links use it. Search engines are told the wrong home. | Read the URL from an environment variable (`SITE_URL` on Vercel) and set it to the real domain. |
| S4 | Low | No Content-Security-Policy on public pages (only the admin has a frame rule). Reduces protection against injected scripts. | Add a CSP, starting in report-only mode. Allow Google Maps and the payment providers. |
| S5 | Low | The site sends `x-powered-by: Next.js`. | Set `poweredByHeader: false` in `next.config.ts`. |
| S6 | Low | Sign-in lockout is per email only. Someone can keep a real account locked for 15 minutes by guessing. No per-IP limit. | Add a per-IP limit on `/auth/login`. |
| S7 | Low | The check that web and API share `INTERNAL_API_KEY` only runs when the key is set. If it is ever empty in production, public write routes are open (still rate limited). Render generates it today. | Make the API refuse to start in production without it. |
| S8 | Info | A Stripe test key was in a local commit earlier (never pushed to history). | Rotate that test key if not done. |
| S9 | Info | Live Stripe and Paypack mode and the live email settings were not visible to me. | Confirm the live keys are production ones before launch and that `COUNT_TEST_GIFTS` is `0` or unset on Render. |

No cross-site scripting, SQL injection, authentication bypass or data exposure was found in the code or in the probes I ran.

## 5. Priorities

1. Fix the Render `SITE_URL` and `CORS_ORIGINS` (S2): 5 minutes, protects card payments.
2. Make the site URL configurable and set it (S3).
3. Add the `exceljs` dependency overrides and redeploy (S1).
4. Get the outside items moving: Paypack credentials (CMPM-7, 8), SMTP and DNS (CMPM-17), custom domain (CMPM-21), social links (CMPM-16).
5. Run the handover verification checklist on the live site with the Ministry, including a card and a mobile-money gift in test mode, then a restore demonstration (CMPM-20, 22).
6. Add the CSP, per-IP sign-in limit, and production guard for the internal key (S4, S6, S7).
