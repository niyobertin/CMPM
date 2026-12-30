# Search engines (SEO)

What the site does by itself, what the owner must do, and how to check it.
Nothing here registers or verifies the site: those steps need the owner's Google and Microsoft accounts.

## Main address: comfortmypeople.org (decided 2026-12-30)

| Domain | What it serves (checked 2026-12-30) |
| --- | --- |
| `comfortmypeople.org` | This website |
| `comfortmypeopleglobal.com` | A separate, older WordPress site |
| `comfortmypeople.vercel.app` | A second copy of this website |

Canonical links, the sitemap and share links all follow `SITE_URL`, so set
`SITE_URL=https://comfortmypeople.org` on the website (the Vercel copy too) and on the API.

The old WordPress site on `comfortmypeopleglobal.com` still competes with this one for the ministry's name.
When the ministry is ready to retire it, redirect (301) each of its old addresses (`/wp-sitemap.xml` lists them)
to the closest page here. Until then, ask it to link to `comfortmypeople.org`.

## What is built in

- Per page: title, description, canonical address, `hreflang`, Open Graph and X card
  (`apps/web/src/lib/metadata.ts`; search titles and descriptions are the `seo` block in each dictionary).
- `/sitemap.xml`: built from published records, so new news, events, projects and testimonials appear by themselves.
- `/robots.txt`, and `X-Robots-Tag: noindex` on the dashboard, sponsor portal, receipts, thank-you and unsubscribe
  pages. Children's profile pages are `noindex`. Access to private data is controlled by sign-in and signed links, not by these.
- Structured data: Organization (`NGO`) and WebSite on public pages, `BlogPosting` on news posts, `BreadcrumbList` on pages with breadcrumbs.
- Staging and preview copies are kept out: automatic for Vercel previews, `SITE_NOINDEX=1` elsewhere.
- With `SITE_URL` on a real domain, `*.vercel.app` copies are `noindex` and `www.` redirects to the bare domain.

## Environment variables (website, at build time)

| Name | Purpose |
| --- | --- |
| `SITE_URL` | Public address, e.g. `https://comfortmypeople.org` |
| `GOOGLE_SITE_VERIFICATION` | Code from Search Console's "HTML tag" method |
| `BING_SITE_VERIFICATION` | Code from Bing's `msvalidate.01` tag |
| `SITE_NOINDEX` | `1` on staging servers only |

Changing any of them needs a rebuild. On Dokploy add them under *Build-time Arguments* and *Environment*.

## Registering

### 1. Prove you own the domain

- **Google** ([Search Console](https://search.google.com/search-console/)): *Add property* → *Domain* →
  add the TXT record it shows at your DNS provider. This covers http, https and subdomains.
  Or choose *URL prefix* → *HTML tag*, put the `content` value in `GOOGLE_SITE_VERIFICATION`, rebuild, then *Verify*.
- **Bing** ([Webmaster Tools](https://www.bing.com/webmasters/)): *Import from Google Search Console*, or add a site,
  choose the meta tag, put its value in `BING_SITE_VERIFICATION`, rebuild, then *Verify*.

### 2. Submit the sitemap

In both tools open *Sitemaps* and submit `https://comfortmypeople.org/sitemap.xml`.

### 3. Ask for the important pages

Google: paste the address into *URL Inspection* → *Request indexing*. Bing: *URL Submission*.
Start with `/en`, `/en/about`, `/en/programmes`, `/en/donate`, `/en/sponsor`, `/en/contact`.

### Yahoo and DuckDuckGo

Neither has its own registration. Yahoo's results and much of DuckDuckGo's come from Bing's index,
so Bing registration is what covers them.

## Monitoring

- Weekly for the first month, then monthly: *Pages* (Google) and *Site Explorer* (Bing) for errors such as
  "Not found", "Duplicate without user-selected canonical" or "Crawled, not indexed".
- *Performance* / *Search Performance*: clicks, impressions, queries and position. Compare month on month.
- *Core Web Vitals* and [PageSpeed Insights](https://pagespeed.web.dev/) on the home, donate and news pages.
- Indexing takes days to weeks and is never guaranteed.

## Checking after a change or deploy

```bash
pnpm --filter web seo:check https://comfortmypeople.org
```

It reads robots.txt and the sitemap, then checks every listed page (status, title, description, canonical,
share tags, one `h1`, image `alt`, structured data, duplicates, internal links) and the private addresses.
It checks that structured data parses; validate its meaning with
[Rich Results Test](https://search.google.com/test/rich-results) and [Schema Markup Validator](https://validator.schema.org/).

## Known gaps

- An unknown news, event or project address shows the 404 page with `noindex` but answers status 200,
  because Next.js streams these pages.
- There is no separate "Our Team" or "Partners" page: leadership is a section of About, and partners are not shown.
- The organisation's postal address is left out of structured data until the ministry confirms it.
- The public contact email is a personal Gmail address; a domain address would look more trustworthy.
- French, Swahili and Kinyarwanda search texts need a native reviewer before those languages are switched on.

## Keeping it healthy

- Give every news post, event and project its own title and a one or two sentence summary: they become the search result.
- Give every photo a description of what it shows.
- Link posts to the project they are about.
- Ask partner organisations and the ministry's social profiles to link to the website.
