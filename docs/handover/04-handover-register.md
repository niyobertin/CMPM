# Handover Register

**CMP Ministries Platform** — handover volume 4 of 5. The record of what is being handed over, who owns it, what is still open, and the sign-off.

## 1. Deliverables

| # | Deliverable | Where | Status |
| --- | --- | --- | --- |
| 1 | Source code (website, API, shared package) | GitHub repository, `main` branch | Delivered |
| 2 | Database schema and migrations | `apps/api/src/migrations`, applied automatically on API start | Delivered |
| 3 | Starting content and first administrator | `pnpm db:seed` | Delivered |
| 4 | Deployment blueprint | `render.yaml`, Dockerfiles, `docs/deploy.md` | Delivered |
| 5 | Backups and restore check | `ops/backup.sh`, `ops/restore-check.sh`, `cmp-backup` cron | Delivered; **first real restore to be recorded** |
| 6 | Automated tests and CI | `apps/api/test`, `.github/workflows/ci.yml` | Delivered |
| 7 | System documentation (vol. 1) | `docs/handover/01-system-documentation.*` | Delivered |
| 8 | User manual with screenshots (vol. 2) | `docs/handover/02-user-manual.*` | Delivered |
| 9 | Installation, deployment and operations guide (vol. 3) | `docs/handover/03-…` | Delivered |
| 10 | API reference (vol. 5) | `docs/handover/05-api-reference.*` | Delivered |
| 11 | Role guides and verification checklist | `docs/handover/*-guide.md`, `verification-checklist.md` | Delivered |
| 12 | Audit reports | `docs/audit/` | Delivered |
| 13 | Training plan (three 90-minute sessions) | §6 below | To be scheduled |

PDF versions of volumes 1–5 and a combined pack are in `docs/handover/pdf/`.

## 2. Accounts and access to transfer

Create each account in the **Ministry's name**, make a named Ministry person the owner, and only then remove the developer. Never transfer by sharing a password in chat or email.

| System | Purpose | Ministry owner (name) | Backup owner | Transferred (date) |
| --- | --- | --- | --- | --- |
| GitHub repository | Source code, CI | | | |
| Vercel | Website hosting | | | |
| Render | API, database, backup cron | | | |
| Domain registrar / DNS | `comfortmypeopleglobal.com` | | | |
| Cloudinary | Photos and videos | | | |
| Paypack | MTN / Airtel collections, webhook | | | |
| Stripe | Card payments, subscriptions | | | |
| SMTP / email provider | Receipts, sign-in links, notifications | | | |
| Backup bucket (R2 / B2 / S3) | Off-site database dumps | | | |
| Google Cloud (OAuth) | Sponsor "Continue with Google" | | | |
| Africa's Talking (optional) | Receipt SMS | | | |
| Uptime monitor | `/health` and home page alerts | | | |
| Dashboard administrator accounts | Two named Ministry administrators | | | |

**Rule:** at least two Ministry people hold administrator access to every row above, so no single person leaving can lock the Ministry out.

## 3. Secrets to rotate at handover

After ownership moves, generate fresh values and update them in the hosting dashboards: `INTERNAL_API_KEY` (web **and** API), `DONATION_SECRET` (invalidates old receipt links), provider API keys and webhook secrets, SMTP password, backup-bucket key, `CLOUDINARY_URL`. Then deactivate the developer's dashboard account and remove their access to GitHub, Vercel, Render and providers.

## 4. Open decisions and external dependencies

These are from the project documents and need the Ministry's answer before or soon after launch.

| # | Item | Owner | Where it matters |
| --- | --- | --- | --- |
| 1 | Paypack merchant account, minimum amount, fees, settlement schedule | Ministry finance | Mobile-money donations go live |
| 2 | Stripe account in the Ministry's name, with bank account | Ministry | Card and monthly gifts go live |
| 3 | Which staff hold the **Finance** role (they confirm card gifts and record settlements) | Ministry | Staff accounts |
| 4 | Campaigns to launch with goals and end dates | Ministry | Dashboard → Campaigns |
| 5 | Approval of the receipt wording in all four languages | Ministry | `donation.receipt` translations |
| 6 | RWF ↔ USD rate for sponsorship reporting (currently 1,400) | Ministry finance | `RWF_PER_USD` in `packages/shared/src/sponsorship.ts` |
| 7 | Hosting and domain (CMPM-21), official work email (CMPM-17) | Ministry | Go-live |
| 8 | Newsletter email service and social links (CMPM-16), Google Business Profile (CMPM-19) | Ministry | Marketing |
| 9 | Native-speaker review of French, Kiswahili, Kinyarwanda translations | Ministry | `apps/web/src/i18n/review.md` |
| 10 | Legal review of privacy, terms, refund policy (30-day window, card refunds 5–10 business days) and French/Swahili/Kinyarwanda versions | Legal adviser | `/privacy`, `/terms`, `/refund-policy` |
| 11 | Confirm guardians' consent wording matches the privacy policy | Ministry | Children's pages |
| 12 | Receipt SMS provider (optional) | Ministry | `AT_*`, `SMS_SENDER_ID` |
| 13 | Mobile money outside Rwanda: which countries and rates | Ministry | `MOMO_COUNTRIES`, `MOMO_USD_RATES` |

## 5. Known limitations

(Technical detail in System Documentation §9.)

1. One API instance only, because live notifications are held in memory.
2. Stripe subscriptions created before the recurring-billing release must be matched by hand until their next linked event.
3. The dashboard interface is English only; content inside it is edited in four languages.
4. Legal pages are English only.
5. The demo data used for the screenshots in the User Manual (Aline Uwase, Pastor John Miller, Hope Church Ohio, etc.) is fictional and exists only in a throw-away local database — it is not in production.

## 6. Training plan

Three sessions of about 90 minutes. Each ends with the participants doing the matching lines of the verification checklist themselves.

| Session | Audience | Topics | User Manual |
| --- | --- | --- | --- |
| 1 | Everyone | Signing in, the dashboard, changing your password, roles, what the audit log records | Part 3 |
| 2 | Content editors | News, events, programmes, testimonials, gallery, page texts, translations, media library; children's profiles, consent, publishing and sharing; contact messages | Parts 4, 6 |
| 3 | Finance | Following a donation from Donate page to receipt; confirming gifts; in-kind gifts; fund allocations; reports and exports; recording a settlement | Part 5 |
| 4 (optional) | Administrators / IT | Staff accounts, settings, audit, backups and restore check, deploys, troubleshooting | Part 7, Volume 3 |

## 7. Support after handover

| Item | Agreed arrangement |
| --- | --- |
| Warranty period for defects found in delivered features | _to be agreed_ |
| Response time for outages (site down, payments failing) | _to be agreed_ |
| Contact for technical questions | _name, email, phone_ |
| Change requests | Raised as issues in the GitHub repository; each change goes through CI before deploy |

## 8. Acceptance and sign-off

The Ministry confirms that the deliverables in §1 were received, that the accounts in §2 are owned by Ministry staff, and that the verification checklist (`docs/handover/verification-checklist.md`) was run on the staging site with the results recorded.

| | Handed over by | Accepted for Comfort My People Ministries |
| --- | --- | --- |
| Name | | |
| Role | | |
| Signature | | |
| Date | | |

Verification checklist run on (date): ____________________    Result: ☐ all lines passed   ☐ exceptions listed in the checklist
