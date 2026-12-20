# Finance guide

## How a donation flows

1. The donor fills the 3 steps on the Donate page (or on a child's page) and gets a reference like
   `CMP-261208-7KQ4X`.
2. **Mobile money (MTN / Airtel via Paypack):** the donor approves on their phone; the gift confirms
   by itself and a receipt is issued.
3. **Card (Stripe):** the donor pays on Stripe's secure page; the gift confirms by itself and a receipt
   is issued, like mobile money.
4. Confirmed gifts get a sequential receipt number (R-000123). The donor sees a printable receipt; an
   email/SMS confirmation is sent when those services are connected.

## Refunds and manual changes

Card gifts confirm automatically. To refund one, refund it in the Stripe dashboard first, then
Dashboard → Donations → open the donation → *Change status* → *Refunded / reversed*, enter the Stripe
payment ID (`pi_…`) and a note. The change is kept in the
donation history and the audit log. Use *Refunded / reversed* for refunds.

## Donations list and exports

Filters: status, channel, dates (Kigali time), search by reference, name or email.
*Export CSV (Excel)* downloads exactly what the filters show. Test payments are hidden unless *Tests* is ticked.

## In-kind gifts

Dashboard → In-kind gifts → open a gift → *Next step*:
offered → **approved** → **received** (enter the quantity received) → **closed**, or declined.
*Record distribution* each time items are handed out; the page shows what remains. Estimated values are
never counted as cash.

## Sponsorship fund allocations

Gifts to "Sponsor a student" without a specific child go into the **general sponsorship fund**.
Dashboard → Children → open a child → *Allocate from fund* → amount and what it pays for. You can never
allocate more than the fund holds. Allocations count toward the child's progress.

## Reports

Dashboard → Reports: totals per currency, trend per month, by channel, purpose, campaign, top donors,
per child, and in-kind gifts. *Excel (CSV)*, *Gifts (CSV)* and *Print / PDF*.

The **Sponsorship overview** on Reports and the Dashboard shows sponsors, active sponsorships, monthly
commitments and sponsorship gifts per currency. These figures are a separate breakdown: confirmed
sponsorship gifts are already included once in the Donations totals, so never add the two sections
together. Pending, failed or abandoned payment attempts are excluded from paid amounts.

## Reconciliation

When Paypack or Stripe pays out to the bank: Dashboard → Reconciliation → *Record settlement*.
Enter the bank reference, date, gross, fees and net (gross − fees must equal net) and attach the
provider's transaction list as CSV (`reference, amount, fee`). Each line is marked:

- **Matched** — the gift and amount agree.
- **Amount differs** — check the gift and the statement.
- **No matching gift** — a payment we have no record of; investigate.

"Collected but not yet settled" lists confirmed gifts still waiting for a payout.
