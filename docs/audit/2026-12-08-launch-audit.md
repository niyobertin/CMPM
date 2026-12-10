# CMP Ministries — launch audit (8 December 2026)

Scope: public website (`apps/web /[lang]`), donation engine and admin CMS (`apps/web /admin` + `apps/api`).
Branch audited: `claude/new-session-a56352` @ `15f0859`. No code was changed.

**Evidence labels:** **[B]** verified in the browser · **[A]** verified against the running API / database ·
**[C]** observed in code · **[U]** unverified.

## How the audit was run

- An isolated stack was started so nothing touched your dev data or sent real messages:
  database `cmpm_audit` (migrated + seeded), API on `:4200` with SMTP disabled (emails saved as `.eml` files),
  payment simulator on, production web build (`next build && next start`) on `:3200`.
- Test accounts: `admin@audit.test`, `editor@audit.test`, `finance@audit.test`, `viewer@audit.test`
  (passwords generated for this run, local only). Donors used `@audit.test` addresses and fake MTN/Airtel numbers.
- API test suite: **35/35 passed** (separate database `cmpm_audit_test`).
- Viewports: 360×780, 768×1024, 1440×900. Screenshots are in `docs/audit/screenshots/`.
- Not available: Paypack credentials (sandbox or live), PayPal API, Google OAuth, Cloudinary, any staging host.
  Every journey that depends on them is marked **[U]**.

> Note on your local servers: ports 3000/4000 (this worktree) and 4100 (an older build from `/Users/apple/Desktop/CMPM`)
> were already running. The `.env` in `apps/api` holds **real Gmail SMTP credentials**, so the dev API on :4000 delivers
> real email. That is why the audit used its own instance.

---

## 0. Fix status (updated after the first fix pass, same day)

| Item | Status | Proof |
| --- | --- | --- |
| Blocker 1 — Paypack test mode in `render.yaml` | Fixed in config; API warns at start-up if production runs in test mode. Paypack itself still **unverified** (no account) | `render.yaml`, `server.ts` |
| Blocker 2 — backups discarded | Fixed: cron runs `node dist/backup.js` → S3-compatible bucket (R2/B2/S3), checksum in metadata, fails loudly when unset | AWS SigV4 test vector passes; built bundle uploaded a dump that `pg_restore --list` reads (28 tables). Real bucket **unverified** |
| Blocker 3 — child exposure | Fixed with a safe default: public API/pages show **first name**, class and area only; no school, no share buttons. Ministry still to confirm the policy | test `the public sees a first name only…`; browser |
| Blocker 4 — Donations totals wrong past 300 | Fixed: totals computed by the API over all matches; 50 per page with Previous/Next; stable order; CSV exports every row | 120 gifts → RWF 120,000 on list and Reports; pages 1–3 = 120 unique rows |
| Blocker 5 — pending forever | Fixed: MoMo/Airtel pending > 30 min (`PENDING_EXPIRY_MINUTES`) → final provider check → `failed`; a later provider confirmation still records one paid gift. Card gifts untouched | `payment-expiry.test.ts` |
| Blocker 6 — translations | **Open** (content work for the Ministry, not code) | — |
| #7 Sponsor in header/menu | Fixed; header made compact (language code "EN/FR/SW/RW") so 8 links fit at 1280–1920 px in all four languages | browser, all locales |
| #8 In-kind offers | Fixed: finance/admin get a bell + email. *Correction:* the donor acknowledgment email already existed (it was sent after my first check) | `donations.test.ts` |
| #9 Rate limits | Fixed: contact/newsletter/gifts 5 per 10 min, donations 10, sponsor sign-in 10, per visitor (website forwards the visitor IP; trusted only with the internal key) | `rate-limit.test.ts` |
| Extra — admin stat cards split numbers ("RWF 1 / 20,00 / 0") | Fixed: amounts never break mid-number; narrow cards drop the icon; Reports totals too | browser 360/768/1280/1440 |
| Extra — 360 px phones scrolled sideways in Swahili/Kinyarwanda | Fixed: Donate heart icon shown from `sm` up | browser, all locales |

API tests: 47/47 (12 new). Medium/low items in section 6 from #10 on are still open.

## 1. Launch verdict

| Area | Verdict | Why |
| --- | --- | --- |
| Public website | **Ready with conditions** | Fast, accessible, four locales work. Needs: translated content (FR/SW/RW bodies are English), Sponsor in the main nav, a Rwanda contact, security headers, real 404 status. |
| Live donations (MTN / Airtel via Paypack) | **Not ready** | Never tested against Paypack (no account). `render.yaml` hard-codes `PAYPACK_MODE=development`, which would mark every real gift as a test and move no money. Pending gifts never expire. |
| Card / PayPal | **Ready with conditions** | Works as a hand-off to the existing PayPal fundraiser page; finance must confirm each card gift by hand. Decide whether that is acceptable. |
| Student sponsorship | **Not ready** | Public child pages show full name + school + class + village together, plus social share buttons — a child-safeguarding decision is needed before any child is published. No sponsor "request" workflow exists (only gifts to a child). |
| Admin CMS | **Ready with conditions** | Roles, drafts, publishing, audit trail all work. Donation list totals are wrong past 300 records; no pagination; in-kind offers alert no staff. |

## 2. Top launch blockers

1. **Paypack never exercised end-to-end, and production config would run it in test mode.**
   `render.yaml:39` sets `PAYPACK_MODE: development`; `paypack.ts` then flags every gift `isTest`, the donor sees
   "Test payment: no real money was moved", and reports/settlements exclude it. **[C]**
   *Before launch:* get the Paypack account, run the sandbox checklist below on staging, then set `PAYPACK_MODE=production`
   in the Render dashboard (remove the hard-coded value from `render.yaml`).
2. **No usable database backup in the deployed setup.** The `cmp-backup` cron in `render.yaml` writes `pg_dump` to
   `/tmp` inside a throw-away container and prints its size — the file is lost when the job ends. **[C]**
   *Before launch:* upload the dump off-site (S3/Backblaze/R2) or rely on Render's managed backups (confirm plan
   retention), and run `ops/restore-check.sh` once against a real dump.
3. **Child-safeguarding exposure on public sponsorship pages.** `GET /api/v1/students` and `/[lang]/sponsor/child/[code]`
   publish full name, school, class and location together, with WhatsApp/Facebook share buttons. **[A][B]**
   *Before launch:* the Ministry decides the publication policy (recommended: first name only, district not village,
   no school name, no share buttons on child pages); enforce it in the API response, not only in the UI.
4. **Donation list "Received" total is silently wrong after 300 records.** With 350 confirmed gifts the Donations page
   showed **RWF 300,000 / 300 gifts** while Reports showed **RWF 350,000 / 350**. The list is `take(300)` with no
   pagination and the total is summed client-side. **[A][B]** (`apps/api/src/modules/donations/queries.ts:22`,
   `apps/web/src/app/admin/(panel)/donations/page.tsx:92`)
5. **Abandoned mobile-money payments stay "pending" forever.** No expiry job exists; the status page polls indefinitely
   and "Waiting for payment" in the admin grows without bound. **[C]**
6. **Content not translated.** Seed bodies are English only; `/fr/news/...` shows English text and the admin reports
   "Need translation: 5" for news. **[B]** CLAUDE.md requires four locales on every public page.

## 3. Feature matrix

| # | Feature | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Public routes ×4 locales | 200 for Home, About, Our Work, Impact, Donate, Sponsor, Testimonials, News, Events, Gallery, Contact | All 200 in en/fr/sw/rw; `/` → 308 to locale | Pass | [A] curl sweep |
| 2 | "Our Work" / "In-Kind Giving" routes | Discoverable | Our Work = `/programmes`; in-kind is a form at the bottom of `/donate` (no own page) | Partial | [B] |
| 3 | Unknown slug | HTTP 404 | Renders "Page not found" but returns **HTTP 200** (news, events, child) | Fail | [A] |
| 4 | Sitemap | All locales | 25 URLs, **English only** | Partial | [A] |
| 5 | MoMo donation — success | One paid donation, one receipt | Simulator: 1 donation `succeeded`, receipt R-000001, 1 email + 1 SMS queued | Pass (simulator) | [B][A] |
| 6 | MoMo — double-click submit | One donation | Button disables ("Processing…"); 1 row | Pass | [B][A] |
| 7 | Repeated provider confirmation | Exactly one paid + one receipt | 30 parallel status polls + callbacks → 1 `succeeded` event, 1 receipt number, 1 email | Pass | [A] |
| 8 | MoMo — failure | Clear failure + retry | "The payment didn't go through… No money was taken" + Try again | Pass | [B] |
| 9 | Retry after failure | Keeps amount/method | "Try again" → `/donate#give`, form starts empty | Partial | [B][C] |
| 10 | Cancellation by donor | Way to cancel a pending request | No cancel control; pending only resolves via provider | Missing | [C] |
| 11 | Refresh on status page | Status persists | Signed link; reloading re-polls provider; tampered token → "couldn't find" | Pass | [B] |
| 12 | Paypack sandbox/live | Verified on provider | No credentials | Unverified | [U] |
| 13 | Paypack webhook | Signed, re-checks provider | HMAC on raw body + `checkStatus` before change | Pass (code) | [C] |
| 14 | RWF formatting | `RWF 5,000`, no decimals | Correct in form, status, receipt, email | Pass | [B] |
| 15 | Phone validation | Rejects invalid RW numbers | "Please enter a valid Rwandan mobile number." | Pass | [B] |
| 16 | Card / PayPal | Hand-off + staff confirmation | Redirect to PayPal fundraiser page; finance confirms manually | Needs confirmation | [C] |
| 17 | Monthly giving | Recurring gift recorded | Card only; no recurring link between PayPal and our record | Needs confirmation | [C] |
| 18 | Gift to a specific child | Only consented + published | Consented child accepted; non-consented → 400 "not open for gifts" | Pass | [A] |
| 19 | Sponsorship "request" | Visitor requests, staff see status | No request entity — sponsorship = gift with `studentId` | Missing / Needs confirmation | [C] |
| 20 | Sponsor portal (`/sponsor/my`) | Email-link sign-in | Page renders; sign-in flow not exercised | Unverified | [U] |
| 21 | In-kind offer | Recorded, staff alerted, donor acknowledged | Recorded `GIFT-…`; donor acknowledgment email sent; **no staff notification** (fixed, see §0) | Partial | [B][A] |
| 22 | Contact message | Recorded, staff alerted, accurate confirmation | Recorded; in-app alert to admin/editor; confirmation shown | Pass | [B][A] |
| 23 | Role permissions | Per `permissions.ts` | 13 endpoints × 4 roles match the matrix; viewer cannot write; editor cannot see donations | Pass | [A] |
| 24 | Drafts private | Draft never public | Draft not in public API or list; detail page shows not-found | Pass | [A][B] |
| 25 | Publish | Visible immediately in all locales | Visible in list; first visit per locale to the new slug **404s once**, then works | Partial | [B][A] |
| 26 | Dashboard totals reconcile | List = Reports | Diverge past 300 records (see blocker 4) | Fail | [A][B] |
| 27 | Test gifts excluded from reports | Excluded | Excluded from Reports, Settlements, Donations default view | Pass | [B] |
| 28 | Login lockout | Throttle brute force | 15-minute lockout after repeated failures | Pass (code) | [C] |
| 29 | Public form spam control | Rate limit + honeypot | Honeypot only; no rate limit on contact/newsletter/gifts/donations | Partial | [C] |
| 30 | Production build | Builds from a clean API | Passes; **fails** when the API is an older version (news `createdAt` missing → `RangeError`) | Partial | [A] |
| 31 | Backups | Off-site, restorable | Render cron discards the dump | Fail | [C] |
| 32 | Monitoring / error tracking | Alerts on failures | `/health` exists; no error tracking; uptime monitor documented, not configured | Partial | [C] |
| 33 | Web security headers | CSP, frame-ancestors | API has helmet; **website sends none** (admin can be framed) | Fail | [A] |
| 34 | Capacity (1,000 concurrent) | Measured on staging | No staging available | Unverified | [U] |

## 4. Page-by-page UI review

**Home** `/[lang]` — 1440 [`09-home-1440`], 360. Clear promise ("Building hope, one family at a time"), Donate + Explore
CTAs above the fold, impact numbers, programmes, news, testimonials. Good.
- Header nav has no **Sponsor a Student** (only in footer/home section). Sponsorship is a primary journey. **[B]**
- Hero slideshow loads all 5 photos immediately (~238 KB at phone width, 4 invisible). Load slide 2+ after first paint. **[A]**
- Hero source photos are 900 px wide, upscaled on 1440 desktops (soft image). Export ≥1920 px originals. **[B]**
- Impact numbers ("50+ students") are editable settings; confirm they are true before launch. Needs content decision.

**Donate** `/[lang]/donate` — 360 [`01-donate-360`], 768 [`13-donate-768`].
- On a 360 px phone the hero fills the first screen; the amount picker starts below the fold. Shrink the hero on
  this page to ~40 vh or put the form first. **[B]**
- Default is **USD / US$50 / card** for en, fr, sw; only `rw` defaults to RWF. Most Rwandan donors use MoMo.
  Recommend RWF default for any visitor in Rwanda (or for all but monthly). **[B][C]** Decision.
- "Your payment goes straight to the payment provider…" appears twice. **[B]**
- Validation: good — focus moves to the first invalid field with an inline message. **[B]**
- Pending page [`02`] is clear ("Approve the payment on your phone… This page updates by itself"). Add a timeout
  message after ~2 minutes ("Didn't get the prompt? Dial *182*7*1# / try again"). **[B]**
- Failure page [`03`]: clear; "Try again" should return to step 3 with amount and details kept. **[B]**
- Receipt [`04-receipt-360`]: the organisation block collapses to one word per line at 360 px. Stack logo and
  address vertically below `sm`. Also shows "US 501(c)(3) · EIN" on an RWF MoMo gift — confirm wording for Rwandan
  donors. **[B]**
- In-kind form: category silently defaults to "Clothing" (my "notebooks" offer was filed as clothing); add a
  "Choose…" placeholder. After submit, the page is left scrolled to the footer [`05`] so the confirmation is off-screen
  — scroll to and focus the message. **[B][A]**

**Sponsor** `/[lang]/sponsor` [`07`] and child page [`08`].
- "How sponsorship works" says **Give monthly** and "Receive term reports", but MoMo is one-time only and monthly
  forces USD/card. Align copy with what is possible. **[B]**
- Child without a photo shows a large blank green box as the first thing on screen; the child's name appears only
  after scrolling. Use an illustrated placeholder and put name + need first. **[B]**
- Empty state ("New children will appear here soon") also hides API outages (`.catch(() => [])`). Fine for visitors;
  log the error. **[C]**

**Contact** `/[lang]/contact` [`06`]. Only a US (Laramie, WY) address; no Rwanda office, phone, email or WhatsApp.
The Google Maps iframe loads on every visit (heavy on 3G). Add Rwanda contact details; load the map on tap. **[B]**

**News / Events / Programmes / Gallery / Testimonials / About / Impact** — render in all four locales; content bodies
fall back to English. Testimonials marquee duplicates are correctly `aria-hidden`. **[B]**

**Mobile menu** [`12`] — Escape closes it. Menu lists Sponsor sign-in / Staff login but not **Sponsor a Student** or
**Donate**; focus stays on the trigger when opened by tap (recheck with keyboard). **[B]**

**Admin** — dashboard [`10`], news list on phone [`11`].
- Clear sidebar, search, notifications bell, audit trail, translation status per item. Good.
- On a phone, four stat cards fill the first screen before the list; use a compact 2×2 grid. **[B]**
- List rows have identical "Edit" buttons with no row context for screen readers (`aria-label="Edit <title>"`). **[B]**
- Donations: no pagination; totals truncated (blocker 4). Reports trend axis label "26-12" should read "Dec 2026". **[B]**
- Status selector in the article editor is a custom listbox — works with real clicks; confirm keyboard use. **[B]**

**Accessibility summary:** labels associated (wrapped), `aria-invalid` + focus on errors, skip link, AA contrast on the
Donate button (4.56:1) and footer (10.6:1), visible focus outline, reduced-motion-aware animations. Gaps listed above.

## 5. Production readiness

- **Secrets:** `.env` files are git-ignored; `render.yaml` uses `sync: false` / `generateValue`. Local `apps/api/.env`
  holds a live Gmail app password — rotate it if it was ever shared. **[C]**
- **Donor data:** status/receipt pages need an HMAC-signed token; phone masked (`25078•••560`). CSV export neutralises
  formulas and is audited. Good. **[A][C]**
- **Child data:** private documents stored in the DB, never public. Public fields: see blocker 3.
- **Uploads:** `multer` size limits + image check via `sharp`; production requires Cloudinary (`CLOUDINARY_URL`). **[C]**
- **Logs:** `console.error` only, no donor PII observed in log lines. Add error tracking (Sentry or Render log alerts). **[C]**
- **Migrations:** 11 migrations, run on deploy (`RUN_MIGRATIONS=1`). Applied cleanly to a fresh DB. **[A]**
- **Deploy order:** a web build against an older API failed (`RangeError: Invalid time value` in `lib/format.ts:18`).
  Deploy the API before the website, and make `formatDate` tolerate missing dates. **[A]**
- **Reconciliation:** settlements module + tests exist; Paypack/PayPal CSV import not exercised with real statements. **[U]**
- **Performance (local, production build):** server TTFB < 50 ms for cached pages; JS 250 KB, fonts 74 KB, CSS 12 KB;
  home ≈ 0.8–0.9 MB first visit at phone width. LCP 424 ms locally (no network throttling). **[B][A]**
- **Capacity:** **unverified**. Proposed test on staging only, 1,000 concurrent users for 15 minutes:
  85 % page views (cached HTML), 8 % donate-form loads, 4 % status polling every 3 s, 2 % gift/contact posts,
  1 % admin. Pass criteria: p95 < 1.5 s pages, < 800 ms API, 0 duplicate donations, error rate < 0.5 %.
  Watch the API on Render **starter** + Postgres **basic-256mb**: each status poll calls Paypack; consider caching
  provider checks for a few seconds per donation.

## 6. Prioritised fix list

| # | Sev | Issue | User impact | Repro | Route / file | Proposed fix | Acceptance test |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Critical | Paypack forced to test mode in prod config | Real donors pay nothing; gifts hidden from finance | Read `render.yaml` | `render.yaml:39` | Remove hard-coded value; set in Render per env; add a startup warning when `NODE_ENV=production` and mode≠production | On staging with live mode, a 100 RWF gift shows no "test" banner and appears in Reports |
| 2 | Critical | Backups discarded | Data loss on DB failure | Read cron command | `render.yaml` `cmp-backup` | Upload dump off-site with checksum; monthly restore check | A dump from last night restores via `ops/restore-check.sh` |
| 3 | Critical | Child identity exposure | Safeguarding risk | `GET /api/v1/students` | `sponsorship.routes.ts:31-49`, child page | Policy-driven public fields (first name, district); remove share buttons on child pages | Public API returns only approved fields; no school name in HTML |
| 4 | High | Donation list total truncated at 300 | Finance misreads income | 350 gifts → list says 300 | `queries.ts:22`, `donations/page.tsx:92` | Server-side totals query + paginated list ("Showing 1–50 of 350") | 350 gifts → list and Reports agree |
| 5 | High | Pending gifts never expire | Stuck status pages; noisy admin | Start MoMo, never approve | `donations/service.ts` | Job: after 30 min re-check, then mark `cancelled` (source `system`); status page shows timeout help | Pending > 30 min becomes cancelled; donor page offers retry |
| 6 | High | Translations missing | FR/SW/RW visitors read English | `/fr/news/...` | content entries | Translate seed content; block "Publish" or warn when locales are empty | No item shows "Need translation" at launch |
| 7 | High | Sponsor missing from header/mobile menu | Core journey hard to find | Look at header | `components/layout` | Add "Sponsor a Student" to header + mobile menu | Link visible at 360/768/1440 in all locales |
| 8 | High | In-kind offers alert no staff | Offers wait unseen | Submit gift form | `gifts.routes.ts:15` | `notifyStaff` (finance/admin) + acknowledgment email when email given | New offer shows in bell; `.eml` acknowledgment created |
| 9 | High | No rate limiting on public posts | Spam / provider-cost abuse (each donation starts a MoMo request) | Script 100 POSTs | `app.ts` | Per-IP limits on `/contact`, `/newsletter`, `/gifts`, `/donations`, sponsor sign-in (web server forwards client IP) | 11th post in a minute from one IP → 429 |
| 10 | Medium | Website sends no security headers | Admin can be framed (clickjacking) | `curl -I /en` | `next.config.ts` | `headers()` with CSP `frame-ancestors 'none'` for `/admin`, `X-Content-Type-Options`, `Referrer-Policy` | Headers present on `/en` and `/admin` |
| 11 | Medium | Soft 404s | Bad SEO; broken links look fine | `curl -I /en/news/nope` → 200 | `[slug]` pages | Ensure `notFound()` runs before streaming starts so status is 404 | Unknown slug returns 404 |
| 12 | Medium | New slug 404s on first visit per locale | Shared link right after publishing fails once | Publish draft, open in sw | content actions / route cache | Also `revalidatePath` the detail route on publish | First visit after publish shows the post |
| 13 | Medium | Retry loses donor input | Donor re-types everything on a phone | Fail a MoMo gift → Try again | `donation-status.tsx:39` | Link to `/donate?retry=<ref>` and prefill amount, name, method | Retry opens step 3 with values kept |
| 14 | Medium | Donate form below the fold on phones | Extra scroll before giving | Open `/en/donate` at 360 | donate page hero | Short hero on Donate; form first | Amount picker visible without scrolling at 360×780 |
| 15 | Medium | Default currency USD | Rwandan donors must switch | Open `/en/donate` | `donation-wizard.tsx:35` | Default RWF (decision) | — after decision |
| 16 | Medium | Receipt header breaks at 360 px | Unprofessional receipt | Open receipt on phone | receipt page | Stack header below `sm` | No single-word lines at 360 px |
| 17 | Medium | Contact page lacks Rwanda contact; heavy map iframe | Local visitors can't call/WhatsApp | `/en/contact` | contact page + settings | Add Rwanda phone/WhatsApp/email; map on tap | Contact options visible above the form |
| 18 | Medium | Sponsorship copy promises monthly giving | Mismatch with MoMo one-time | `/en/sponsor` | dictionaries | Rewrite step 2 to "Give once or monthly (card)" | Copy matches available methods |
| 19 | Low | Gift category defaults to Clothing | Misfiled offers | Submit without choosing | `gift-form.tsx` | Placeholder + required | Submitting without a category shows an error |
| 20 | Low | After gift submit, confirmation off-screen | Donor unsure it worked | Submit at 360 | `gift-form.tsx` | Scroll to and focus confirmation | Confirmation in view and announced |
| 21 | Low | Child page without photo | Blank first screen | Child with no photo | child page | Placeholder illustration; name first | Name visible in first screen |
| 22 | Low | Hidden hero slides load at once | ~185 KB wasted on 3G | Load home at 360 | `hero-slideshow.tsx` | Render slides 2–5 after first paint/idle | Only 1 hero image requested before load event |
| 23 | Low | Sitemap English only | Other locales less discoverable | `/sitemap.xml` | `app/sitemap.ts` | Add all locales + `alternates.languages` | 100 URLs (25×4) |
| 24 | Low | Admin a11y: repeated "Edit" labels; mobile stat cards | Slower for SR users / phone staff | Admin lists | admin list components | `aria-label` per row; compact stat grid | — |
| 25 | Low | Test receipts consume real receipt numbers | Gaps in numbering when tests run on prod DB | Simulator gift → R-000001 | `lifecycle.ts:48` | Separate sequence or prefix for tests | Test receipt shows `T-…` |
| 26 | Low | `docs/blueprint.md` missing | CLAUDE.md points to a missing file | — | `CLAUDE.md` | Add or remove the reference | — |

## 7. What already works well

- Donation lifecycle is solid: row lock + transition table, provider status re-check (callbacks never trusted),
  unique receipt numbers, de-duplicated receipt notifications — proven under 30 concurrent confirmations.
- Signed donor links, masked phone, honeypots, audited CSV exports with formula neutralising.
- Role model is simple and enforced in the API (verified for all four roles).
- Drafts stay private; editor publishing is clear ("Saved and published."), with per-language translation status.
- Clean, consistent visual language; Donate CTA always visible (header) on phone, tablet and desktop; good contrast.
- 35/35 API tests pass; migrations run cleanly on an empty database; docs for finance, staff and admins exist.

## 8. Decisions needed from the Ministry

1. Public child profile policy (fields, photos, sharing) — blocker 3.
2. Is sponsorship only "give to a child", or should visitors submit a sponsorship request that staff follow up?
3. Default currency/method for donors (RWF/MoMo vs USD/card) and whether monthly MoMo is needed.
4. Card gifts: keep the PayPal fundraiser hand-off with manual confirmation, or integrate the PayPal API?
5. Receipt wording for Rwandan donors (US 501(c)(3)/EIN line), in four languages.
6. Rwanda contact details to publish; confirm impact numbers on the home page.
7. Who holds the Finance role; pending-payment timeout (30 min suggested).

## 9. Finishing the unverified checks

Needed: Paypack sandbox credentials (`PAYPACK_CLIENT_ID/SECRET/WEBHOOK_SECRET`, mode `development`) and a staging
API URL Paypack can reach for webhooks; a staging site (Vercel preview + Render) we're authorised to load-test;
Cloudinary test account; optionally Google OAuth test client.

1. On staging, give 100 RWF via MTN and Airtel sandbox numbers: success, decline, no-response (timeout), and
   resend the same webhook 5× (`x-paypack-signature` from the dashboard). Expect one `succeeded` event and one receipt.
2. Verify the donor never sees the test banner when `PAYPACK_MODE=production`.
3. Sponsor portal: request a sign-in link at `/en/sponsor/my`, open it from the `.eml`, confirm only own children show.
4. Import a Paypack statement CSV into Settlements and reconcile against the test gifts.
5. Run the 1,000-user mix above with k6 against staging only.
