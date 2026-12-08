# Payments and SMS setup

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

## Card: existing PayPal page

Unchanged by contract. Donors get a CMP reference and complete the gift on PayPal; Finance confirms each
gift in Dashboard → Donations → Change status after checking the PayPal statement.

## Bulk SMS (CMPM-18): Africa's Talking

1. Create an Africa's Talking account (or use `AT_USERNAME=sandbox` to test).
2. **Apply for the sender ID** (e.g. `CMP`) in the Africa's Talking dashboard; approval by the operators
   takes several days. Buy SMS credit.
3. Set on the API server:
   ```
   AT_USERNAME=...        # "sandbox" for tests
   AT_API_KEY=...
   SMS_SENDER_ID=CMP      # only after approval; empty uses the provider's default sender
   ```
4. Delivery reports: in Africa's Talking → SMS → Callback URLs, set
   `https://<api-domain>/api/v1/sms/delivery`.
5. Test with the Ministry's own numbers first: Dashboard → Bulk SMS → Add contact → New SMS campaign.

The same provider sends the **donation receipt SMS** (queued once per confirmed gift, retried up to 5 times).

Contacts who opt out are never messaged. Import file columns: `name, phone, group, language`.

| Item | Owner | Status |
| --- | --- | --- |
| Paypack merchant account + application | Ministry finance | Pending |
| Paypack webhook (development, then production) | Developer | Pending account |
| Africa's Talking account + SMS credit | Ministry | Pending |
| Sender ID approval (`CMP`) | Ministry, via Africa's Talking | Pending |
| PayPal API access (automatic card confirmation, optional) | Ministry | Pending |
