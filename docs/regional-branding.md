# Regional branding

Visitors in Rwanda see **Comfort My People Ministry**; everyone else sees **Comfort My People International**.
Only names, the logo wording and page titles change. Donations, currency (USD), payments, campaigns and receipts are
identical in both regions and never depend on location.

## How it works
- `packages/shared/src/region.ts` is the single place for the two brands and the detection rules.
- `apps/web/src/proxy.ts` picks the region and rewrites to `/<region>/<locale>/…` (the region never shows in the address bar).
  Order: the visitor's saved choice (`cmp_region` cookie, 1 year) → the cached country (`cmp_geo`, 1 day) →
  the hosting platform's country header → International.
- Pages live under `app/[region]/[lang]/`. Both regions are prerendered, so the right name is in the HTML from the first byte (no flicker).
- Code reads the brand with `getBrand()` (`src/lib/region.ts`). UI text uses the `{org}` and `{orgAbbr}` placeholders,
  filled in by `getDictionary()`. Do not type the organisation name into components.
- Receipts, invoices and statements keep `siteConfig` (the legal entity) on purpose.

## Configuration
- **No environment variable is needed.** Detection reads `x-vercel-ip-country` (Vercel), then `cf-ipcountry` (Cloudflare).
  Other hosts: have the proxy/CDN send one of those headers; without it every visitor is International until they pick a region.
- Locally there is no country header: pick a region with the selector, or test detection with
  `curl -H "x-vercel-ip-country: RW" http://localhost:3000/en`.

## Campaigns menu
Groups come from the published campaign records: Active, Upcoming (start date in the future), Completed (end date passed)
and Emergency appeals (campaigns flagged "Emergency appeal" that have not finished). Set the optional start date and the
emergency flag in Dashboard → Campaigns. Existing campaigns without them stay Active.
