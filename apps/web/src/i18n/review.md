# Translation review

The contract requires the ministry's named reviewer to approve every translation.
French, Kiswahili and Kinyarwanda in `dictionaries/` are first drafts written by
the developer and **all need review** before launch.

## Needs review

- [ ] `home.*` in `fr.ts`, `sw.ts`, `rw.ts` — rewritten for the redesign (hero, highlights, sponsorship, give banner, sponsor stories, scripture verse); check Bible wording against the translation the ministry uses
- [ ] `pages.about.missionText` in `fr.ts`, `sw.ts`, `rw.ts` — now the CMPI mission statement (plus `footer.mission`)
- [ ] `nav.evangelism`, `nav.bertin`, `pages.evangelism.*`, `pages.bertin.*` in `fr.ts`, `sw.ts`, `rw.ts` — new pages
- [ ] `breadcrumb.*`, `donation.giveMoney`, `donation.giveGift` in `fr.ts`, `sw.ts`, `rw.ts` — breadcrumbs and the donate popup tabs
- [ ] `fr.ts` — whole file
- [ ] `sw.ts` — whole file
- [ ] `rw.ts` — whole file (pay attention to the mission statement and the
      focus-area names "Habeho icumbi / amazi / urumuri / uburezi")

## Approved

_(move items here with reviewer name and date)_

## Sponsor portal additions (Dec 2026)

- [ ] `child.age … child.shareText` (filters, sharing, card amounts) in `fr`, `sw`, `rw`
- [ ] `portal.statChildren … portal.statement` (incl. monthly, data request, yearly statement) (dashboard, sidebar groups, descriptions, sign-out dialog, payments, receipts, notifications, profile and security) in `fr`, `sw`, `rw`

## Empty states and pagination (Dec 2026)

- [ ] `nav.breadcrumb`, `common.dismiss` (toast close button), `empty.*` (titles and texts for empty lists) and `pagination.*` in `fr`, `sw`, `rw`

## Campaigns page and sharing (Dec 2026)

- [ ] `nav.campaigns`, `pages.campaigns.*` (page, home section, give button, share/copy link and share message) and `empty.campaigns` in `fr`, `sw`, `rw` — check that "Ubukangurambaga" is the word staff want for a fundraising campaign in Kinyarwanda

## Header dropdown menu (Dec 2026)

- [ ] `nav.programmes`, `nav.mainMenu`, `navMenu.groups.*` (About / Our Work / Updates) and `navMenu.descriptions.*` (one line under each menu link) in `fr`, `sw`, `rw` — in `sw` and `rw` especially; check the group names are not confused with the item names under them (e.g. rw "Ibyerekeye" vs "Abo turi bo")

## Event and campaign announcement emails (Dec 2026)

Lives in the API, not the web dictionaries: `apps/api/src/modules/email/announcement-email.ts` (`copy`).
Needs review in fr, sw, rw: subject lines, intro sentence, button labels, "When" / "Where", "Or open this link:".

## Donation card currency hint (Dec 2026)

- [ ] `donation.methodHints.card` in `fr`, `sw`, `rw` — verify wording that card gifts are charged in US dollars.

## Payment success modal (Dec 2026)

- [ ] `donation.status.paymentReceived`, `donation.status.close`, `donation.status.downloadInvoice`, `donation.receipt.currency` in `fr`, `sw`, `rw`.

## Home sponsorship section and USD amounts (Dec 2026)

- [ ] `child.sponsorMe`, `child.monthlyAmount`, `child.mobileMoneyAmount`, `child.seeAll` in `fr`, `sw`, `rw` — check "mobile money" is understood as wording for MTN/Airtel payments.
- [ ] `donation.convertedToRwf` in `fr`, `sw`, `rw` — the note now takes `{amount}`: the phone will show the converted RWF amount for a USD gift.
- [ ] `donation.unavailable` in `fr`, `sw`, `rw` — reworded to mention frequency only (currency is always USD now).
- [ ] `child.giveText` in `fr`, `sw`, `rw` — changed to say the gift covers one month of sponsorship (amounts are monthly and fixed).

## Sponsor notifications (Dec 2026)

- [ ] `portal.notify.*` (mark all read, unread, email preferences, the "receipts are always emailed" note, category names) in `fr`, `sw`, `rw`.
- [ ] API wording: `apps/api/src/modules/notifications/templates.ts` (`defaults` and `smsDefaults`: payment received, payment failed, renewal reminder, plus the short SMS texts) in `fr`, `sw`, `rw`. Kinyarwanda SMS is the most important one to check.
- [ ] API wording: bell titles in `apps/api/src/modules/donations/payment-notifications.ts` (`accountLine`, `failedLine`).

- [ ] `donation.errors.serviceDown` in `fr`, `sw`, `rw` (shown when a payment cannot be started).
- [ ] `donation.status.backToPage` ("Back to where you were") in `fr`, `sw`, `rw`.
