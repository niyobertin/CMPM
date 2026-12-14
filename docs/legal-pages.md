# Legal pages (privacy, terms, refund policy)

Live at `/en/privacy`, `/en/terms` and `/en/refund-policy`, linked from every page's footer and listed in the sitemap.
The text lives in `apps/web/src/content/legal.ts` (English only while the site is English only).

Before launch, the Ministry's legal adviser should review and confirm:

- The contact line uses `siteConfig.email` and `siteConfig.phone` (`apps/web/src/config/site.ts`); confirm they are the Ministry's own.
- The refund window (30 days) and refund times (card 5–10 business days).
- That guardians' consent for child information matches what the privacy policy says.
- French, Swahili and Kinyarwanda versions are still to be written if those languages are switched back on.
