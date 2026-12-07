---
name: cmp-i18n
description: How translations work on the CMP Ministries site — the four locales (en, fr, sw, rw), typed dictionaries, locale routing, formatting numbers/dates/RWF, and translation review. Use when adding or changing any user-visible text, adding a language, formatting amounts or dates, or touching the language switcher.
---

# CMP translations

Locales: `en` (default), `fr`, `sw` (Kiswahili), `rw` (Kinyarwanda).
Config: `apps/web/src/i18n/config.ts`.

## Where strings live

- `src/i18n/dictionaries/en.ts` is the **source of truth** and defines the
  `Dictionary` type.
- `fr.ts`, `sw.ts`, `rw.ts` are typed `satisfies Dictionary`, so a missing or
  misspelt key fails `pnpm typecheck`.
- Server Components: `const t = await getDictionary()` (reads the locale from
  `next/root-params`).
- Client Components: receive the strings they need as props from the server
  parent. Do not import dictionaries into client code (keeps bundles small).

## Adding text

1. Add the key to `en.ts` under the right namespace (`nav`, `common`, `home`,
   `pages.<page>`, `forms`, `footer`).
2. Add the same key to `fr.ts`, `sw.ts`, `rw.ts`.
3. If you are not confident in a translation, still write your best version and
   add the key path to `src/i18n/review.md` under "Needs review". The ministry's
   named reviewer approves every translation before launch (contract requirement).

Keep strings whole sentences — never concatenate fragments, word order differs
between languages. Use `{name}`-style placeholders with `format(t.x, { name })`
from `@/i18n/format`.

## Formatting

Use helpers from `src/lib/format.ts`, never `toLocaleString` inline:

- `formatNumber(1200, lang)` → "1,200" / "1 200"
- `formatRwf(25000, lang)` → "RWF 25,000"
- `formatDate(iso, lang)` → localized long date

`Intl` has limited Kinyarwanda data; the helpers map `rw` to `rw-RW` and fall
back to `en` patterns where needed.

## Routing

- URLs are always prefixed: `/en/news`, `/rw/news`.
- `src/proxy.ts` picks the locale for bare paths: saved `NEXT_LOCALE` cookie →
  `Accept-Language` → `en`.
- `LanguageSwitcher` swaps the first path segment and saves the cookie.

## CMS content

Page content (news, programmes, events…) is English-only in the mock data for
now. When the API lands it returns content for the requested locale with an
English fallback; components should not change.
