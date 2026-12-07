# CMP Ministries — website and dashboard (`apps/web`)

Next.js 16 frontend: the public site (`/en`, `/fr`, `/sw`, `/rw`) and the staff dashboard (`/admin`).
It has no database of its own: all data comes from the API (`apps/api`).

## Setup

```bash
cp apps/web/.env.example apps/web/.env.local   # API_URL and INTERNAL_API_KEY (same value as the API)
pnpm dev                                        # runs web (3000) and api (4000) together
```

Without `API_URL` the public site still builds and serves the built-in sample content.

## How it talks to the API

- `src/lib/api.ts` — server-side fetch helper (adds the internal key and the staff token).
- Public pages read published content through `src/cms/store.ts` (`"use cache"` + `cacheTag`);
  dashboard saves call `updateTag`, so the site updates immediately while pages stay static.
- Staff sign in through the API; its session token is kept in an httpOnly cookie and sent as a
  bearer token on every admin request. The API checks permissions on every call.
- Content forms are generated from the field definitions in `@cmp/shared/resources`
  (the API validates with the same rules).
