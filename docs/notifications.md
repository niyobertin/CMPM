# Notifications

One system for staff bells, sponsor bells, email and SMS. Code: `apps/api/src/modules/notifications/`,
event list: `packages/shared/src/notifications.ts`.

## How a notification travels

1. Something happens (a payment is confirmed, a letter arrives, the outbox backs up).
2. The code calls `notifyStaff({ event, … })` or `notifySponsor({ event, … })`.
3. Recipients come from the catalogue: staff by **permission** (never a typed email), sponsors by the email of the person it concerns.
4. Each person's preferences are applied (category × channel). Transactional events (receipts, failed payments) are always emailed.
5. In-app: a row in `staff_notifications` / `sponsor_notifications` (deduped), pushed at once to open browsers over server-sent events.
6. Email/SMS: a row in the `notifications` outbox, sent by the worker with retries.

## Outbox (reliability)

| Rule | Value |
| --- | --- |
| Worker | every 30 s, and 5 s after start; passes never overlap |
| Claiming | `UPDATE … FOR UPDATE SKIP LOCKED` → `sending`; two workers never send the same message |
| Retry | exponential: 1, 2, 4, 8, 16 min (cap 6 h); up to 6 attempts, then `dead` (dead letter) |
| Crash recovery | a message `sending` for over 10 min goes back to `queued` |
| Not configured (no SMTP / no SMS provider) | message waits 10 min at a time **without using attempts**; a system alert is raised |
| Manual retry | Notifications → Delivery logs → Retry (admin only); "Retry all undelivered" |
| Monitoring | every 5 min: backlog (≥ 20 due or oldest ≥ 15 min), dead letters, SMTP misconfigured, worker silent > 5 min → in-app alert to admins, at most once per 6 h per problem |
| Alert repair | confirmed payments whose staff alert is missing are re-alerted every 5 min (idempotent) |

## Real-time delivery

`GET /admin/notifications/stream` and `GET /sponsor/notifications/stream` (SSE, session required, one channel per
person). The browser reaches them through the Next route handlers `/admin/api/notifications/stream` and
`/api/sponsor/notifications/stream` (the session cookie is httpOnly). `EventSource` reconnects by itself and sends
`Last-Event-ID`; the API replays everything newer. If the stream cannot open, the bell polls every minute.
Single API instance only (Render `starter`): for several instances replace `publish()` in `hub.ts` with Postgres `LISTEN/NOTIFY`.

## Stripe recurring sponsorships

Webhook `/payments/stripe/webhook` (signature + 5 min tolerance). Events are recorded in `stripe_events` by id; a handled event is skipped, an unfinished one is retried (the route answers 500 so Stripe retries).

| Event | Effect |
| --- | --- |
| `checkout.session.*` | as before; also remembers the subscription id on the gift |
| `invoice.paid` / `invoice.payment_succeeded` | invoice re-fetched from Stripe. First invoice confirms the Checkout gift; later invoices create **one donation per invoice** (unique on provider + invoice id) → receipt, staff alert, sponsorship `lastPaymentAt` |
| `invoice.payment_failed` | the renewal's donation becomes `failed` once; staff + sponsor told; sponsorship **stays active**; a later `invoice.paid` for the same invoice turns the same record `succeeded` |
| `invoice.upcoming` | sponsor reminder, once per renewal date |
| `customer.subscription.updated` | `past_due`/`unpaid` or "ends at period end" → staff alert only |
| `customer.subscription.deleted` | active sponsorship → `cancelled`, staff alert (a late `updated` never revives it) |

Out of order: an invoice arriving before its Checkout event finds its gift through the subscription metadata
(`subscription_data[metadata][reference]`, set on every new monthly Checkout) or by asking Stripe.
**Subscriptions created before this change have no metadata and no stored subscription id**: until their next
Checkout-linked event they cannot be matched (see limitations).

## Event and recipient matrix

| Event | Who is told | Channels |
| --- | --- | --- |
| `payment.received` | staff with `donations:read` (admin, finance) | bell, email |
| `payment.failed`, `payment.renewal-failed` | admin, finance | bell, email |
| `payment.reversed` | admin, finance | bell |
| `gift.offered` (in-kind) | admin, finance | bell, email |
| `sponsorship.started`/`cancelled`/`past-due` | staff with `sponsorship:read` (admin, editor, finance) | bell (past-due: + email) |
| `child.letter` | admin, editor, finance | bell, email |
| `message.contact` | admin, editor | bell |
| `system.*` (backlog, dead letters, SMTP, sender stopped) | admin (`settings:write`) | bell |
| `sponsor.payment-received` | the donor/sponsor concerned | bell (receipt email is sent by the donation flow) |
| `sponsor.payment-failed` | the donor/sponsor concerned | bell, email, SMS (if phone) — always |
| `sponsor.renewal-upcoming` | the sponsor concerned | bell, email (opt-out) |
| `sponsor.child-update` | sponsors of that child | bell (names the child), email (generic) |
| `sponsor.letter-delivered` | the sponsor who wrote it | bell, email |

Guests (no portal account) still get transactional email; they have no bell. Sponsors are identified by their verified email, so they only ever read their own rows.

## Privacy rules built in

- Email and SMS never contain a child's name, photo or the text of an update (the signed-in portal bell does). Exception kept from before: the "letter delivered" email names the child the sponsor wrote to.
- Delivery logs show recipient, type, status and error, never message content.
- Template variables are limited to `name`, `amount`, `reference`, `date`; unknown placeholders are dropped and values escaped.
- Test sends go only to the signed-in user's own address.
- Optional sponsor email carries a signed one-click unsubscribe link per category plus `List-Unsubscribe`.

## SMS

Same outbox. Numbers are normalised with `normalizeRwandaPhone` (`07…` → `2507…`). English, French, Kiswahili and Kinyarwanda texts live in `templates.ts` (`smsDefaults`). Needs `AT_USERNAME` / `AT_API_KEY` (Africa's Talking) and ideally an approved `SMS_SENDER_ID`.

## Settings that matter

`SMTP_HOST`/`SMTP_URL` (+ `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`), `AT_USERNAME`, `AT_API_KEY`, `STRIPE_WEBHOOK_SECRET`, and in Stripe: send `invoice.paid`, `invoice.payment_failed`, `invoice.upcoming`, `customer.subscription.updated`, `customer.subscription.deleted` to the webhook (in addition to the Checkout events).
