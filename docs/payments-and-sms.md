# Payments and receipt SMS setup

## Mobile money: Paypack (MTN MoMo + Airtel Money)

One Paypack account collects from both MTN and Airtel numbers. API docs: https://docs.paypack.rw

1. The Ministry creates a Paypack merchant account and an **application** with the *cashin* privilege.
   Copy the `client_id` and `client_secret` (the secret is shown once).
2. In the application, add a **webhook**:
   - URL: `https://<api-domain>/api/v1/payments/paypack/webhook`
   - Mode: `Development` while testing, `Production` when live; Status: Active
   - Copy the **webhook secret**.
3. Set on the API server:
   ```
   PAYPACK_CLIENT_ID=...
   PAYPACK_CLIENT_SECRET=...
   PAYPACK_WEBHOOK_SECRET=...
   PAYPACK_MODE=development   # production when live
   ```
4. Restart the API. MTN MoMo and Airtel Money appear on the Donate page automatically.

How it works: the donor enters their number; the API sends a *cashin* request; the donor approves on
their phone; Paypack's signed webhook (`X-Paypack-Signature`, HMAC-SHA256 of the raw body) arrives and the
API re-checks the transaction with Paypack before marking the gift received. The status page also polls,
so gifts confirm even if a webhook is late. Repeated webhooks never double-count a gift.

**To confirm with Paypack before going live:** minimum amount, whether amounts are RWF, the exact
status wording (`successful` / `success` are both accepted), and the Airtel provider name.

Alternatives already in the code (used only when Paypack is not configured): direct MTN MoMo
(`MTN_MOMO_*`) and Airtel (`AIRTEL_*`) adapters.

## Mobile money in other countries
The payment form asks for the donor's country (detected automatically, changeable) and checks the number against that
country's format: Rwanda, Uganda, Kenya, Tanzania, Zambia, Ghana, DR Congo and Malawi (`packages/shared/src/donations/countries.ts`
lists the networks each one has). Rwanda works as above. Other countries use the **direct** MTN / Airtel adapters (Paypack is
Rwanda only) and stay switched off until you set, in `apps/api/.env`:
- `MOMO_COUNTRIES=UG,KE` the countries your MTN / Airtel accounts may collect in.
- `MOMO_USD_RATES=UGX=3700,KES=129` local currency units per US dollar. The gift is still recorded in USD; the phone is charged
  `USD × rate` in whole local units. Without a rate the country shows "not available yet" instead of charging at a guessed rate.
`GET /api/v1/donations/momo-countries` shows what is on. Each donation stores the payer's country (`payer_country`).
MTN's sandbox/production target environment is per country; confirm your MTN subscription covers each country you list.

## Card: Stripe Checkout

Card gifts in RWF or USD go through Stripe Checkout: https://docs.stripe.com/payments/checkout.
After the donor fills in the donation form, they are sent to Stripe's secure payment page (Visa,
Mastercard, Apple Pay / Google Pay where available) and then back to our thank-you page. Our site
never sees the card number.

1. The Ministry needs a **Stripe account** in its own name (https://dashboard.stripe.com/register),
   with its bank account added for payouts.
2. Developers → API keys: copy the **secret key** (`sk_test_…` while testing, `sk_live_…` when live).
3. Developers → Webhooks → *Add endpoint*: URL `https://<api-domain>/api/v1/payments/stripe/webhook`,
   events `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`. Copy its **signing secret** (`whsec_…`).
4. Set on the API server and restart:
   ```
   STRIPE_SECRET_KEY=sk_test_…
   STRIPE_WEBHOOK_SECRET=whsec_…
   ```

How it works: the donation is recorded as *pending* with its CMP reference, and the API opens a Checkout
Session for exactly that amount (the reference is stored on the session and the payment). When the donor
returns, the thank-you page asks the API, which asks **Stripe** whether the session is paid, and only then
marks the gift received (receipt email queued). The webhook does the same for donors who close their
browser early: its signature is checked, but the status still comes from Stripe's API, never from the
webhook body. Expired sessions and async payment failures become *failed*; async payment success confirms
paid checkout. A donor who left the payment page can go back to it from
the thank-you page while the session is open. With a `sk_test_` key, card gifts are flagged as tests.

Without `STRIPE_SECRET_KEY`, the card option is not offered (in development, `PAYMENTS_SIMULATOR=1`
simulates it).

Monthly gifts open a Stripe **subscription**: the first payment is recorded and confirmed as above. Later
monthly charges appear in the Stripe dashboard but are not added here automatically; reconcile them from
Stripe. Refunds are made in Stripe, then recorded in Dashboard → Donations → *Change status*.

## Donation receipt SMS (optional)

Bulk SMS is handled outside this platform. The only SMS the platform sends is the short receipt text to
mobile-money donors after a confirmed gift (queued once per gift, retried up to 5 times). It is off until
an SMS account is configured on the API server:

```
AT_USERNAME=...        # Africa's Talking; "sandbox" for tests
AT_API_KEY=...
SMS_SENDER_ID=CMP      # once approved; empty uses the provider's default sender
```

| Item | Owner | Status |
| --- | --- | --- |
| Paypack merchant account + application | Ministry finance | Pending |
| Paypack webhook (development, then production) | Developer | Pending account |
| SMS account for receipt texts (optional) | Ministry | Pending |
| Stripe account + secret key + webhook signing secret (card gifts) | Ministry | Pending |
