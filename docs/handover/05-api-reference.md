# CMP Ministries Platform — API Reference

Generated from the route files in `apps/api/src/modules` (2026-12-21). Base URL: the API host (for example `https://api.comfortmypeopleglobal.com`). All bodies are JSON unless stated. Staff and sponsor sessions are sent as `Authorization: Bearer <token>`. Requests from the website server also carry `x-internal-key`. Errors are `{ "error": "message", "fields": { "field": "message" } }` with the usual HTTP status (400 validation, 401 not signed in, 403 role not allowed, 404 not found, 429 rate limited).

System endpoint: `GET /health` → `{"status":"ok","database":"up and running..."}`.

The "Access" column says who may call it. Staff permissions (`content:write`, `donations:read` …) are granted to roles as listed in the System documentation, section "Roles and permissions".

## Audit

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/audit` | Staff · `audit:read` |

## Auth

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | Public (sign-in) |
| POST | `/api/v1/auth/logout` | Staff session |
| GET | `/api/v1/auth/me` | Staff session |
| PATCH | `/api/v1/auth/me` | Staff session |
| POST | `/api/v1/auth/password` | Staff session |

## Categories

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/project-categories` | Public |
| GET | `/api/v1/admin/project-categories` | Staff · `content:read` |
| POST | `/api/v1/admin/project-categories` | Staff · `content:write` |
| PUT | `/api/v1/admin/project-categories/:id` | Staff · `content:write` |
| PATCH | `/api/v1/admin/project-categories/:id/active` | Staff · `content:write` |
| POST | `/api/v1/admin/project-categories/:id/move` | Staff · `content:write` |
| DELETE | `/api/v1/admin/project-categories/:id` | Staff · `content:write` |

## Content

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/content/:type` | Public |
| GET | `/api/v1/admin/content-counts` | Staff · `content:read` |
| GET | `/api/v1/admin/content/:type` | Staff · `content:read` |
| GET | `/api/v1/admin/content/:type/:id` | Staff · `content:read` |
| POST | `/api/v1/admin/content/:type` | Staff · `content:write` |
| PUT | `/api/v1/admin/content/:type/:id` | Staff · `content:write` |
| PATCH | `/api/v1/admin/content/:type/:id/status` | Staff · `content:write` |
| POST | `/api/v1/admin/content/:type/:id/move` | Staff · `content:write` |
| DELETE | `/api/v1/admin/content/:type/:id` | Staff · `content:write` |

## Dashboard

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/dashboard` | Staff session |

## Donations

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/donations/methods` | Public |
| GET | `/api/v1/donations/momo-countries` | Public |
| GET | `/api/v1/donations/campaign-totals` | Public |
| POST | `/api/v1/donations` | Website server (internal key) |
| GET | `/api/v1/donations/:reference` | Public |
| POST | `/api/v1/donations/:reference/cancel` | Public |
| POST | `/api/v1/payments/stripe/webhook` | Provider signature |
| POST | `/api/v1/payments/paypack/webhook` | Provider signature |
| GET | `/api/v1/admin/donations` | Staff · `donations:read` |
| GET | `/api/v1/admin/donations/summary` | Staff · `donations:read` |
| GET | `/api/v1/admin/donations.csv` | Staff · `donations:read` |
| GET | `/api/v1/admin/donations/:id` | Staff · `donations:read` |
| POST | `/api/v1/admin/donations/:id/resend-receipt` | Staff · `donations:write` |
| POST | `/api/v1/admin/donations/:id/verify` | Staff · `donations:write` |
| POST | `/api/v1/admin/donations/:id/refund` | Staff · `donations:write` |
| POST | `/api/v1/admin/donations/:id/status` | Staff · `donations:write` |

## Gifts

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/gifts` | Website server (internal key) |
| GET | `/api/v1/admin/gifts` | Staff · `donations:read` |
| GET | `/api/v1/admin/gifts/:id` | Staff · `donations:read` |
| POST | `/api/v1/admin/gifts/:id/status` | Staff · `donations:write` |
| POST | `/api/v1/admin/gifts/:id/distributions` | Staff · `donations:write` |

## Inbox

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/contact` | Website server (internal key) |
| POST | `/api/v1/newsletter` | Website server (internal key) |
| GET | `/api/v1/admin/messages` | Staff · `inbox:read` |
| PATCH | `/api/v1/admin/messages/:id` | Staff · `inbox:write` |
| DELETE | `/api/v1/admin/messages/:id` | Staff · `inbox:write` |
| GET | `/api/v1/admin/subscribers` | Staff · `inbox:read` |
| PATCH | `/api/v1/admin/subscribers/:id` | Staff · `inbox:write` |
| DELETE | `/api/v1/admin/subscribers/:id` | Staff · `inbox:write` |
| GET | `/api/v1/admin/subscribers.csv` | Staff · `inbox:read` |
| POST | `/api/v1/newsletter/unsubscribe` | Public |
| GET | `/api/v1/admin/newsletters` | Staff · `inbox:read` |
| POST | `/api/v1/admin/newsletters` | Staff · `inbox:write` |

## Letters

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/letters` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/letters/:id` | Staff · `sponsorship:read` |
| PATCH | `/api/v1/admin/letters/:id` | Staff · `sponsorship:write` |

## Media

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/media` | Staff · `content:read` |
| POST | `/api/v1/admin/media` | Staff · `media:write` |
| POST | `/api/v1/admin/media/video/sign` | Staff · `media:write` |
| POST | `/api/v1/admin/media/video/register` | Staff · `media:write` |
| PATCH | `/api/v1/admin/media/:id` | Staff · `media:write` |
| DELETE | `/api/v1/admin/media/:id` | Staff · `media:write` |
| GET | `/api/v1/media/:file` | Public |

## Notifications

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/notifications` | Staff session |
| GET | `/api/v1/admin/notifications/list` | Staff session |
| GET | `/api/v1/admin/notifications/stream` | Staff session |
| POST | `/api/v1/admin/notifications/read-all` | Staff session |
| POST | `/api/v1/admin/notifications/bulk` | Staff session |
| POST | `/api/v1/admin/notifications/test` | Staff session |
| GET | `/api/v1/admin/notifications/preferences` | Staff session |
| PUT | `/api/v1/admin/notifications/preferences` | Staff session |
| GET | `/api/v1/admin/notifications/events` | Staff session |
| GET | `/api/v1/admin/delivery` | Staff · `delivery:read` |
| GET | `/api/v1/admin/delivery/health` | Staff · `delivery:read` |
| POST | `/api/v1/admin/delivery/retry-dead` | Staff · `delivery:write` |
| POST | `/api/v1/admin/delivery/:id/retry` | Staff · `delivery:write` |
| GET | `/api/v1/admin/delivery/templates` | Staff · `delivery:read` |
| GET | `/api/v1/admin/delivery/templates/:key/:locale` | Staff · `delivery:read` |
| GET | `/api/v1/admin/delivery/templates/:key/:locale/preview` | Staff · `delivery:read` |
| PUT | `/api/v1/admin/delivery/templates/:key/:locale` | Staff · `delivery:write` |
| DELETE | `/api/v1/admin/delivery/templates/:key/:locale` | Staff · `delivery:write` |
| POST | `/api/v1/admin/delivery/templates/:key/:locale/test` | Staff · `delivery:write` |
| GET | `/api/v1/sponsor/notifications` | Sponsor session |
| GET | `/api/v1/sponsor/notifications/unread-count` | Sponsor session |
| GET | `/api/v1/sponsor/notifications/stream` | Sponsor session |
| POST | `/api/v1/sponsor/notifications/read-all` | Sponsor session |
| POST | `/api/v1/sponsor/notifications/bulk` | Sponsor session |
| GET | `/api/v1/sponsor/notification-preferences` | Sponsor session |
| PUT | `/api/v1/sponsor/notification-preferences` | Sponsor session |

## Reports

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/reports` | Staff · `donations:read` |
| GET | `/api/v1/admin/gifts.csv` | Staff · `donations:read` |

## Search

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/search` | Staff session |

## Settings

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/settings` | Public |
| PUT | `/api/v1/admin/settings/:key` | Staff · `settings:write` |
| GET | `/api/v1/texts` | Public |
| PUT | `/api/v1/admin/texts` | Staff · `content:write` |

## Settlements

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/settlements` | Staff · `donations:read` |
| POST | `/api/v1/admin/settlements` | Staff · `donations:write` |
| GET | `/api/v1/admin/settlements/:id` | Staff · `donations:read` |
| PUT | `/api/v1/admin/settlements/:id` | Staff · `donations:write` |
| DELETE | `/api/v1/admin/settlements/:id` | Staff · `donations:write` |
| PATCH | `/api/v1/admin/settlements/:id/items/:itemId` | Staff · `donations:write` |
| GET | `/api/v1/admin/reconciliation/outstanding` | Staff · `donations:read` |

## Sponsorship

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/sponsor/me` | Sponsor session |
| POST | `/api/v1/sponsor/letters` | Sponsor session |
| PATCH | `/api/v1/sponsor/profile` | Sponsor session |
| POST | `/api/v1/sponsor/password` | Sponsor session |
| GET | `/api/v1/admin/students/:id/records` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/students/:id/letters` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/students/:id/activity` | Staff · `sponsorship:read` |
| POST | `/api/v1/admin/students/:id/allocations` | Staff · `donations:write` |
| POST | `/api/v1/admin/students/:id/progress` | Staff · `sponsorship:write` |
| DELETE | `/api/v1/admin/students/:id/progress/:reportId` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/students/:id/documents` | Staff · `sponsorship:write` |
| GET | `/api/v1/admin/students/:id/documents/:documentId` | Staff · `sponsorship:read` |
| DELETE | `/api/v1/admin/students/:id/documents/:documentId` | Staff · `sponsorship:write` |
| POST | `/api/v1/sponsor/register` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/password-login` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/login` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/session` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/link` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/forgot` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/reset` | Public (sponsor sign-in) |
| GET | `/api/v1/sponsor/google/url` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/google` | Public (sponsor sign-in) |
| POST | `/api/v1/sponsor/logout` | Sponsor session |
| GET | `/api/v1/admin/sponsors` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/sponsors.csv` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/sponsors/:id` | Staff · `sponsorship:read` |
| POST | `/api/v1/admin/sponsors` | Staff · `sponsorship:write` |
| PATCH | `/api/v1/admin/sponsors/:id` | Staff · `sponsorship:write` |
| DELETE | `/api/v1/admin/sponsors/:id` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/sponsors/:id/invite` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/sponsors/sync` | Staff · `sponsorship:write` |
| GET | `/api/v1/students/:code` | Public |
| GET | `/api/v1/students` | Public |
| GET | `/api/v1/sponsorship/fund` | Public |
| GET | `/api/v1/admin/students` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/students.csv` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/students/template.xlsx` | Staff · `sponsorship:read` |
| POST | `/api/v1/admin/students/import/preview` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/students/import/commit` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/students/import` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/students` | Staff · `sponsorship:write` |
| GET | `/api/v1/admin/students/:id` | Staff · `sponsorship:read` |
| PUT | `/api/v1/admin/students/:id` | Staff · `sponsorship:write` |
| PATCH | `/api/v1/admin/students/:id/visibility` | Staff · `sponsorship:write` |
| DELETE | `/api/v1/admin/students/:id` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/students/:id/photo` | Staff · `sponsorship:write` |
| POST | `/api/v1/admin/students/:id/updates` | Staff · `sponsorship:write` |
| DELETE | `/api/v1/admin/students/:id/updates/:updateId` | Staff · `sponsorship:write` |
| GET | `/api/v1/admin/sponsorships` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/sponsorships.csv` | Staff · `sponsorship:read` |
| GET | `/api/v1/admin/sponsorships/:id` | Staff · `sponsorship:read` |
| POST | `/api/v1/admin/sponsorships` | Staff · `sponsorship:write` |
| PATCH | `/api/v1/admin/sponsorships/:id` | Staff · `sponsorship:write` |
| DELETE | `/api/v1/admin/sponsorships/:id` | Staff · `sponsorship:write` |

## Users

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/v1/admin/users` | Staff session |
| POST | `/api/v1/admin/users` | Staff session |
| PATCH | `/api/v1/admin/users/:id` | Staff session |

