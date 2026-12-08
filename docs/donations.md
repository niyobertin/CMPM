# Donation requirements and access (CMPM-4)

What the donation release needs from the Ministry, where each item is configured, and its status.
Environment variable names only — values live in the hosting provider, never in git.

## Decisions to confirm

| Decision | Current setting | Where to change |
| --- | --- | --- |
| Currencies | RWF (mobile money), USD (card) | `packages/shared/src/donations/config.ts` |
| Preset amounts | RWF 5,000 / 10,000 / 25,000 / 50,000; USD 25 / 50 / 100 / 250 | same file |
| Minimum / maximum | RWF 500–50,000,000; USD 1–100,000 | same file (confirm Paypack's minimum) |
| Purposes | Where most needed, Sponsor a student, Specific project, Emergency relief, Campaign | same file + translations |
| Campaigns | None yet | Dashboard → Campaigns |
| Monthly giving | Card only (PayPal handles recurring) | `methodCapabilities` in the config |
| Receipt wording | "No goods or services were provided…" + 501(c)(3) note | translations (`donation.receipt`) |
| Ministry approvers | Finance role confirms card gifts and settlements | Dashboard → Staff accounts |

## Provider access

| Provider | Purpose | Variables | Owner | Status |
| --- | --- | --- | --- | --- |
| Paypack | MTN MoMo + Airtel Money | `PAYPACK_CLIENT_ID`, `PAYPACK_CLIENT_SECRET`, `PAYPACK_WEBHOOK_SECRET`, `PAYPACK_MODE` | Ministry finance | Pending account |
| PayPal fundraiser | Card gifts (existing page, unchanged) | Dashboard → Site settings → Giving (`https://www.paypal.com/us/fundraiser/charity/3526118`) | Ministry | Live |
| PayPal API (optional) | Automatic card confirmation | not implemented until access is granted | Ministry | Not requested |
| SMTP | Receipt emails, newsletter, sponsor sign-in links | `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/`SMTP_USER`/`SMTP_PASS` (or `SMTP_URL`), `MAIL_FROM` | Ministry IT (CMPM-17) | Pending |
| SMS (optional) | Receipt text to mobile-money donors | `AT_USERNAME`, `AT_API_KEY`, `SMS_SENDER_ID` | Other team | Out of scope |
| Bank settlement data | Reconciliation | Paypack/PayPal statement CSV + bank reference | Ministry finance | Process agreed in finance guide |

## Test fixtures

- Local payment simulator: `PAYMENTS_SIMULATOR=1` (never in production). Approves ~6 s after the start;
  phone numbers ending in 9 are declined.
- Automated tests: `pnpm test` (API, separate test database) cover validation, the donation lifecycle,
  duplicate confirmations, manual confirmation, in-kind stock, sponsorship consent and allocations,
  reconciliation and webhook signatures.
- Sample settlement CSV: `reference,amount,fee` (see the finance guide).

## Open questions for the Ministry

1. Paypack: minimum amount, fees, settlement schedule to the bank account.
2. Which staff hold the Finance role (they confirm card gifts and record settlements)?
3. Campaigns to launch with the donation release, with goals and end dates.
4. Approval of the receipt wording in all four languages.
