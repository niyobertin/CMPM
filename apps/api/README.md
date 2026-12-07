# CMP Ministries — API (`apps/api`)

Express 5 + TypeORM + PostgreSQL REST API. The website (`apps/web`) is its only client.

## Setup

```bash
pnpm install                         # from the repo root
createdb cmpm_api_dev
cp apps/api/.env.example apps/api/.env   # fill in DATABASE_URL, INTERNAL_API_KEY, ADMIN_*, DONATION_SECRET, CLOUDINARY_URL
pnpm db:migrate                      # TypeORM migrations (synchronize is always off)
pnpm db:seed                         # built-in content, photo library, first administrator
pnpm dev:api                         # http://localhost:4000  (health: /health)
```

| Command (in apps/api) | What it does |
| --- | --- |
| `pnpm dev` | Watch mode with tsx |
| `pnpm build` / `pnpm start` | Bundle to `dist/server.js` and run it (`RUN_MIGRATIONS=1` runs migrations on start) |
| `pnpm migration:generate src/migrations/Name` | New migration from entity changes; add it to `src/migrations/index.ts` |
| `pnpm migration:run` / `migration:revert` | Apply / undo migrations |
| `pnpm seed` | Load built-in content (never overwrites edits) |

## Layout

```
src/
  app.ts            routes and middleware
  config.ts         environment
  data-source.ts    TypeORM connection
  entities/         database tables
  migrations/       schema changes (listed in index.ts)
  auth/             passwords (scrypt), bearer sessions, permissions, audit log
  modules/<area>/   routes + service per feature (content, media, settings, inbox, users, audit, search…)
```

## Endpoints

- Public: `GET /api/v1/content/:type`, `GET /api/v1/settings`, `POST /api/v1/contact`, `POST /api/v1/newsletter`
  (writes require the `X-Internal-Key` header from the web server).
- Auth: `POST /api/v1/auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/password`.
- Staff (`Authorization: Bearer <token>`): `/api/v1/admin/...` content, media, settings, messages,
  subscribers (+ `subscribers.csv`), users, audit, dashboard, search. Each route checks its permission.

## Uploads

Photos go to Cloudinary when `CLOUDINARY_URL` is set (resized to 2000 px, re-encoded, EXIF/GPS removed).
Without it, development uploads are processed with sharp and saved in `UPLOAD_DIR`, served at `/media/:file`.
