# User Manual

**CMP Ministries Platform** — handover volume 2 of 5. For Ministry staff, finance officers, administrators, sponsors and anyone who supports the website.

> **About the screenshots.** All screenshots were taken from a local copy of the system filled with **fictional demo data** (children "Aline Uwase", "Grace Mukamana"; donors "Hope Church Ohio", "Eric Niyonzima"; and so on). Real names, amounts and dates on your live site will differ. The demo copy used the built-in payment *simulator*, so no money moved.

## Contents

1. Introduction — who uses what
2. The public website and giving (visitors and donors)
3. The staff dashboard — the basics (everyone)
4. Website content (content editors)
5. Giving: donations, gifts, reports, reconciliation (finance)
6. Sponsorship: children, sponsors, agreements, letters (editors and finance)
7. Administration: staff accounts, settings, audit (administrators)
8. The sponsor portal (sponsors)
9. Questions and problems

---

## 1. Introduction

The platform has three faces on one address:

| Face | Address | Who uses it |
| --- | --- | --- |
| **Public website** | `https://<website>/en` (also `/fr`, `/sw`, `/rw`) | Visitors, donors, people who want to sponsor a child |
| **Sponsor portal** | `https://<website>/en/sponsor/my` | Sponsors who have an account |
| **Staff dashboard** | `https://<website>/admin` | Ministry staff (English interface) |

### Who can do what in the dashboard

| Role | Typical person | Can |
| --- | --- | --- |
| **Administrator** | Ministry director, IT lead | Everything, including staff accounts, settings and the audit log |
| **Content editor** | Communications officer | Website content, media, page texts, contact messages, newsletter subscribers, children, sponsors and agreements |
| **Finance** | Finance officer | Donations, in-kind gifts, reports, reconciliation, fund allocations; sponsorship (read only); content (read only) |
| **Read only** | Board member, auditor | Reads website content only |

The left-hand menu shows only what your role allows. If you cannot see a page you expect, ask an administrator to check your role.

---

## 2. The public website and giving

### 2.1 Finding your way

![Home page](screenshots/pub-home.jpg)

- The menu has **About Us, Projects, Media, Campaigns** and **Contact**; each opens a short list.
- The **language switcher** changes the whole page between English, French, Kiswahili and Kinyarwanda.
- The **region selector** ("International" / "Rwanda") switches between *Comfort My People International* and *Comfort My People Ministry*. It is chosen automatically from the visitor's country and can be changed by hand. Only names and wording change — giving works the same in both.
- **Sign in** is for sponsors. The gold **Donate Now** button is on every screen, including phones.

On a phone the menu folds into a button:

![Phone menu](screenshots/pub-mobile-menu.jpg)

### 2.2 Making a donation

Open **Donate Now**. The form has three steps and takes about a minute.

![Donate page, step 1](screenshots/donate-step1.jpg)

**Step 1 — Amount.** Choose *One time* or *Monthly* (monthly is by card only), pick a preset amount (US$25, 50, 100, 250 — or RWF presets) or type your own, and choose where the gift goes: *Where it's needed most*, *Sponsor a student*, *A specific project*, *Emergency relief* or a *Campaign*. The panel on the right explains each choice.

![Step 2 of the form: your details](screenshots/donate-step2.jpg)

**Step 2 — Your details.** Choose *An individual* or *An organisation* (then the organisation's name is asked), enter the full name and the email address for the receipt, and optionally a message to the team. Tick *Keep my gift anonymous in public lists* to hide the name from public lists.

![Step 3 of the form: payment](screenshots/donate-step3.jpg)

**Step 3 — Payment.** Choose how to pay. **Card** (Visa, Mastercard) is always offered when Stripe is connected. **MTN MoMo** and **Airtel Money** appear for visitors whose country is supported (Rwanda, plus any other country the Ministry has switched on).

- *Mobile money:* enter the phone number (the country is detected and can be changed). Press **Give**; a request appears on the phone — enter the PIN to approve. The page updates by itself.
- *Card:* the donor is taken to Stripe's secure page to pay, and returns to the website afterwards. The Ministry never sees the card number.

Further down the same page, visitors can **offer goods instead of money** (clothing, school supplies, building materials, medical items, food) with the *Send gift offer* form; staff handle these under In-kind gifts (§5.4).

![The in-kind gift offer form](screenshots/donate-gift-form.jpg)

After paying, the donor sees a **thank-you page** with a reference such as `CMP-261221-TSBFV`:

![Thank-you page](screenshots/donate-thanks.jpg)

A confirmed gift gets a printable **receipt** with a sequential number:

![Receipt](screenshots/donate-receipt.jpg)

If a mobile-money request is declined or not approved within 30 minutes, the page says the gift did not go through and the donor can try again. **No money is taken for a failed gift.**

### 2.3 Sponsoring a child

**Sponsor a Student** lists the children whose pages the Ministry has published (only after the guardian agreed).

![Children available for sponsorship](screenshots/pub-sponsor.jpg)

Each child has a page with first name, age, class, location and favourites, a monthly amount and a **Sponsor** button. Donors can give as guests, or create an account to follow the child. The **Share** buttons send the child's page by WhatsApp, Facebook or a copied link.

![A child's page](screenshots/pub-child.jpg)

### 2.4 Other public pages

| Page | What it shows |
| --- | --- |
| About | Mission, vision, purpose, team |
| Projects / programmes | What the Ministry does, grouped by category and region |
| Impact | Impact figures and stories |
| Events, News | Upcoming and past events; articles |
| Gallery | Photos and videos, newest first, caption on hover |
| Testimonials | Stories from families |
| Campaigns | Active, upcoming, completed and emergency appeals |
| Contact | Form, address and map |
| Newsletter | Sign-up in the footer |

![Contact page](screenshots/pub-contact.jpg)

![News page](screenshots/pub-news.jpg)

![Gallery](screenshots/pub-gallery.jpg)

The site in French (the same applies to Kiswahili and Kinyarwanda):

![Home page in French](screenshots/pub-home-fr.jpg)

And on a phone, the donation form in Kinyarwanda:

![Donate in Kinyarwanda on a phone](screenshots/pub-donate-rw-mobile.jpg)

---

## 3. The staff dashboard — the basics

### 3.1 Signing in

Go to `https://<website>/admin`, enter your email and password, and press **Sign in**.

![Sign-in](screenshots/admin-login.jpg)

- Passwords have at least 10 characters.
- **Five wrong passwords lock the email for 15 minutes.** Wait, or ask an administrator.
- **Forgot your password?** Use the link under the password box. If a staff account uses that email, it receives a link that works once, for 30 minutes.
- If someone else chose your password (an invitation or a reset by an administrator), the dashboard offers to change it or keep it.
- You are signed out after 30 minutes without doing anything, and after 7 days at the latest. Still use **Sign out** from your name menu on shared computers.

### 3.2 The dashboard page

![Dashboard](screenshots/admin-dashboard.jpg)

- **Menu (left):** CONTENT, SPONSORSHIP, GIVING, COMMUNICATION and ADMINISTRATION groups. On a phone, open it with the ☰ button.
- **Search (top):** press **⌘K** (Mac) or **Ctrl+K** to search content, messages and staff.
- **Bell:** shows new payments, letters, messages and system alerts. It updates live, without reloading. Click an item to open it.
- **View website:** opens the public site.
- **Cards:** money received (per currency), successful donations, unique donors and pending payments. Use the period selector for *All time*, this month, and so on; **Export CSV (Excel)** downloads what you see.
- **Sponsorship overview:** sponsors, active agreements and monthly commitments. These figures are a separate breakdown — **never add them to the donation totals** (confirmed sponsorship gifts are already inside the donation totals).
- **Payments to review:** failed or stuck payments that need a look.

The dashboard also works on a phone:

![Dashboard on a phone](screenshots/admin-dashboard-mobile.jpg)

### 3.3 My account

Open your name (top right) → **My account** to change your name and **password**. Changing the password signs you out everywhere else.

![My account](screenshots/admin-account.jpg)

### 3.4 Notifications

![Notifications](screenshots/admin-notifications.jpg)

The **Notifications** page lists everything the bell showed, lets you mark all as read and choose which kinds of alerts you want (in the bell, by email). Payment receipts and failed-payment alerts for finance cannot be turned off. Administrators and finance staff also see **Delivery logs** (emails and SMS sent, retried or failed); only administrators can retry deliveries and edit message templates.

### 3.5 Tips for every list

Most lists have the same tools: search box, filters, sort, page controls, a **Columns** picker, and **Export** where your role allows. Forms open in a window; fields with a problem turn red and say what to fix. Nothing is saved until you press **Save**.

---

## 4. Website content (content editors)

### 4.1 The golden rules

1. **Write in English first.** It is required, and visitors see it when a translation is missing.
2. **Add the translations.** In the editor's **Publishing** box, change **Writing in** from *English (website language)* to French, Kiswahili or Kinyarwanda and write the same fields in that language. Save each language. Visitors in a language you have not translated see the English text.
3. **Draft is hidden; Published is live immediately** (set under *Status* in the Publishing box).
4. **Describe every image** in a short sentence (it is read aloud to blind visitors). Location data inside photos is removed automatically.

### 4.2 News & events

Menu: **CONTENT → News & events**.

![News list](screenshots/admin-news.jpg)

Press **New article** (or **New event**). Fill in the title, short summary, the article text (the editor has headings, bold, italic, lists, quote and link buttons), focus area, cover image and, for news, whether to **feature at the top**. The **Publishing** box on the right holds the language you are writing in, the **Status** (*Draft (hidden)* or *Published*), the web address (made from the title) and the **Save** button. Events also have date, time and location, and an optional video. Events move to *Past events* automatically after their date.

![News editor](screenshots/admin-news-editor.jpg)

Use the row's menu to edit, publish/unpublish, move up/down or delete.

### 4.3 Projects and categories

**Projects → All projects** lists the programmes; **Categories** is the list behind the website's *Projects* menu.

![Projects](screenshots/admin-programmes.jpg)

- On each project, **Project category** is required, and **Show to visitors in** decides where it appears: Rwanda, International or both.
- **Categories** can be added, renamed in all four languages, reordered (arrows), switched on/off (eye) or deleted. A category that still has projects cannot be deleted — move the projects first or switch the category off.

![Project categories](screenshots/admin-categories.jpg)

### 4.4 Campaigns

![Campaigns](screenshots/admin-campaigns.jpg)

A campaign has a title, summary, optional goal (USD), optional start date (before it, the campaign is *Upcoming* and cannot be given to yet), end date (after it, it moves to *Completed*) and an **Emergency appeal** switch that lists it under Emergency appeals while open.

### 4.5 Team, partners, testimonials

**Organization → Team / Partners / Testimonials.** Team members can show an optional email and phone on the About page. Use the arrows on the list to set the order.

### 4.6 Gallery and media library

![Gallery](screenshots/admin-gallery.jpg)

The gallery shows the newest photo first. Each item has a caption (also its alt text), a category and an optional video — upload the video in **Media** first (MP4 or WebM), then pick it in the gallery item; the photo shows until someone presses play.

![Media library](screenshots/admin-media.jpg)

**Media → Media library** holds every uploaded file. *Choose image* in any form opens this library; *Upload photo* adds a new file.

### 4.7 Page texts

**Pages → Page texts** edits the headings and short texts of the home, about, donate and sponsor pages.

![Page texts](screenshots/admin-texts.jpg)

Press **Edit** on a group, choose the language, change the text and save. Clear a field to go back to the original wording. Where you see `{org}` / `{orgAbbr}`, leave it: the site fills in the right organisation name for the region.

### 4.8 Contact messages and newsletter

**COMMUNICATION → Inbox → Messages:** read, reply by email (click the address), then **Mark read** or **Archive**.

![Messages](screenshots/admin-messages.jpg)

**Inbox → Newsletter:** subscribers from the footer form. **Export CSV** to import them into your email tool.

![Newsletter subscribers](screenshots/admin-subscribers.jpg)

---

## 5. Giving: donations, gifts, reports, reconciliation (finance)

### 5.1 How a donation flows

1. The donor fills the three steps and gets a reference like `CMP-261221-7GPWQ` (status **pending**).
2. **Mobile money (MTN/Airtel via Paypack):** the donor approves on the phone; the gift confirms by itself.
3. **Card:** the donor pays on Stripe's page; the gift confirms by itself.
4. A confirmed gift (**succeeded**) gets a sequential receipt number (R-000123), a receipt email (and SMS for mobile money if configured), and a bell alert for finance.
5. When the provider pays out to the bank, finance records the settlement (§5.5).

Statuses: **pending** (waiting), **succeeded** (received), **failed**, **cancelled**, **reversed** (refunded). Only *succeeded* gifts count as money received.

### 5.2 The donations list

**GIVING → Donations.**

![Donations list](screenshots/admin-donations.jpg)

- Filters: status, channel, dates (Kigali time), and search by reference, name or email. **Export CSV (Excel)** downloads exactly what the filters show.
- Test payments are hidden unless you tick **Tests**.
- Click a row to open the donation.

![Donation detail](screenshots/admin-donation-detail.jpg)

The detail page shows a banner with the status and amount, the transaction information (purpose, who or which child it goes to, method, provider reference, **receipt reference**, dates), the donor, the notifications sent (receipt email, staff alert), the receipt, and a **timeline** of every status change. A **Test mode** badge means no real money moved.

Buttons at the top:

- **View receipt** and **Download** — open or save the donor's receipt (confirmed gifts only).
- **Resend receipt** — emails the receipt again.
- **Actions** menu — *View in Stripe* (card gifts), *Verify payment status* (asks Paypack or Stripe for the real status of a stuck gift), *Issue refund*, *Change status*, *View audit history*. Only the actions that make sense for that gift and your role are shown.

### 5.3 Refunds and manual changes

Card gifts confirm automatically.

- **To refund a card gift in full:** open the donation → **Actions → Issue refund**, write the reason (required, kept in the audit trail) and confirm. The refund is sent to Stripe and the gift becomes *reversed*; it stops counting as revenue.
- **Partial refunds, and refunds made directly in the Stripe dashboard:** refund in Stripe first, then open the donation → **Actions → Change status** → *Refunded / reversed*, enter the Stripe payment ID (`pi_…`) and a note.
- **Mobile-money gifts** cannot be refunded from the system. Return the money through Paypack/the Ministry's own process, then use **Change status** → *Refunded / reversed* with a note.

Every change is kept in the donation's timeline and in the audit log.

### 5.4 In-kind gifts

**GIVING → In-kind gifts.** Visitors can offer goods (clothing, school supplies, building materials, medical, food).

![In-kind gifts](screenshots/admin-gifts.jpg)

Open a gift and press **Next step**: *offered → approved → received* (enter the quantity received) *→ closed*, or *declined*. Press **Record distribution** each time items are handed out; the page shows what remains. Estimated values are never counted as cash.

![In-kind gift detail](screenshots/admin-gift-detail.jpg)

### 5.5 Reports

**GIVING → Reports.**

![Reports](screenshots/admin-reports.jpg)

**Reports** opens a menu with four pages:

| Page | What it shows | Filters |
| --- | --- | --- |
| **Summary** | Small summary cards and graphs: donations per month, by channel, by purpose | From / To, channel, purpose |
| **Donations** | Tabs: by month, channel, purpose, campaign and top donors | From / To, channel, purpose; search for a campaign or donor |
| **Children** | Money received for each child against the monthly amount | Search, funding status |
| **Campaigns & in-kind** | Tabs: campaign progress and in-kind gifts | Search and status (campaigns) |

Every table shows the date and time (Kigali) of the latest gift behind each row. **Excel (CSV)** downloads every row matching the filters, not only the page on screen. **Every gift (CSV)** downloads the individual records, and **Print / PDF** prints the page (use your browser's *Save as PDF*).

### 5.6 Reconciliation (recording a payout)

When Paypack or Stripe pays out to the bank: open **Reconciliation** (address `/admin/settlements`) → **Record settlement**.

![Settlements](screenshots/admin-settlements.jpg)

![Record settlement](screenshots/admin-settlement-form.jpg)

Choose the **Provider** (MTN MoMo, Airtel Money or Stripe) and **Currency**, enter the bank statement reference, date received, gross collected, provider fees and net received in the bank (**gross − fees must equal net**), and attach the provider's transaction list as a CSV with the columns `reference,amount,fee` (references can be the provider's transaction ID or our CMP reference). Press **Save and match**. Each line is marked:

- **Matched** — gift and amount agree.
- **Amount differs** — check the gift and the statement.
- **No matching gift** — a payment we have no record of; investigate.

"Collected but not yet settled" lists confirmed gifts still waiting for a payout.

---

## 6. Sponsorship (editors and finance)

### 6.1 Children

**SPONSORSHIP → Children.**

![Children](screenshots/admin-students.jpg)

1. **Add children:** **Import** from Excel (download the template; one row per child — a wrong row is reported with its row number) or **Add child**.

   ![Add a child](screenshots/admin-student-add.jpg)

2. Open a child → **Upload photo**.
3. **Consent:** only after the guardian has agreed, tick *Guardian consent recorded*. A child without consent cannot be published.
4. **Edit profile** → tick *Publish the public link*. The **Public link** box appears: copy it or share it to WhatsApp, Facebook or email. Anyone with the link can give, without an account.
5. **Post update:** sponsors of that child see it on the child's page in their portal.
6. **School reports** and **documents** (report cards, consent forms) are visible to staff only; each download is recorded in the audit log.

![Child detail](screenshots/admin-student-detail.jpg)

Never put on a child's public page anything the family would not want shared (surnames of other family members, exact home location, health details). Family details are staff-only.

**Allocate from fund.** Gifts to "Sponsor a student" without a specific child go into the **general sponsorship fund** (shown on the Children page). Open a child → **Allocate from fund** → amount and what it pays for. You can never allocate more than the fund holds. Allocations count toward the child's progress.

### 6.2 Sponsors

**SPONSORSHIP → Sponsors** is one directory of everyone who supports a child, whether they gave as a guest or have a portal account.

![Sponsors](screenshots/admin-sponsors.jpg)

Use the tabs (*All / Registered / Guests*), search, status and sort filters. **Export** downloads the filtered list with USD and RWF kept separate. **Add sponsor** records someone who gives by phone or in person.

![Sponsor detail](screenshots/admin-sponsor-detail.jpg)

Open a sponsor to see their children, payments, letters and activity; edit details; **Send invitation**; deactivate portal access; or **Archive** (history is kept; **Restore** brings it back). Sponsors are never deleted so financial history stays intact.

**Inviting a guest sponsor:** *Send invitation* emails a single-use link valid for 30 minutes. When the sponsor opens it, their guest history is linked to a portal account without a duplicate profile. The action is in the audit log.

### 6.3 Sponsorship agreements

**SPONSORSHIP → Sponsorships** — one row per sponsor ↔ child agreement.

![Sponsorships](screenshots/admin-sponsorships.jpg)

**Add sponsorship** creates or matches an agreement; open one to pause, activate, edit or archive it. A guest gift to a child creates a *pending* agreement automatically and confirmation activates it. Pending or failed payments are shown but never count as revenue.

### 6.4 Letters from sponsors to children

Sponsors write to children from their portal. Children have no account, so **our team passes every letter on.**

![Letters](screenshots/admin-letters.jpg)

1. A new letter rings the **bell** and arrives by email for everyone who looks after sponsorship. Both open the letter directly. All letters are under **SPONSORSHIP → Letters**.
2. Read it. If it contains anything unsuitable (phone numbers, addresses, requests for money), do not pass it on — contact the sponsor by email instead.
3. Print it (**Print for the child**) or read it to the child at the next visit.
4. Press **Mark delivered**. The sponsor gets an email and sees "Delivered" in the portal.

![A letter, with Print for the child and Mark delivered](screenshots/admin-letter-detail.jpg)

A sponsor can send up to 5 letters a day.

---

## 7. Administration (administrators)

### 7.1 Staff accounts

**ADMINISTRATION → Staff.**

![Staff accounts](screenshots/admin-users.jpg)

**Add staff member:** name, email, role and, if you like, a password (10+ characters). Leave the password empty to generate one. The person receives an email invitation with it, and can change or keep it when they sign in.

![Add staff member](screenshots/admin-users-add.jpg)

**Edit** changes a role or sets a new password. **Deactivate** signs the person out everywhere and blocks sign-in until you **Reactivate** them. **Remove** takes them off the list for good; their past actions stay in the history, and adding the same email again restores the account. There is always at least one active administrator. **When someone leaves, deactivate or remove their account the same day.**

### 7.2 Site settings

**ADMINISTRATION → Settings** → **Edit** on each group: impact figures, contact details (shown in the footer and on the Contact page with the map), social links and the card donation link.

![Settings](screenshots/admin-settings.jpg)

### 7.3 Audit log

**ADMINISTRATION → Audit log** lists the latest 300 sign-ins and changes with who and when (Kigali time).

![Audit log](screenshots/admin-audit.jpg)

Review it monthly; look for failed sign-ins and unexpected exports.

### 7.4 Security checklist

- Use a long, unique password; never share accounts.
- Only publish a child's page with recorded guardian consent.
- Children's documents can be downloaded only by signed-in staff, and every download is logged.
- Deactivate leavers the same day.
- Run the monthly backup restore check (Volume 3).

---

## 8. The sponsor portal (sponsors)

### 8.1 Creating an account and signing in

On the website press **Sign in**, then **Create account** (name, email, password) and confirm your email using the link we send. You can also use **Continue with Google** where it is enabled. If you already gave as a guest, ask the Ministry to **send you an invitation** — the link connects your earlier gifts to your new account.

![Sign in](screenshots/portal-signin.jpg)

![Create account](screenshots/portal-register.jpg)

Forgot your password? Use *Forgot password* and follow the email.

### 8.2 Your dashboard

![Sponsor dashboard](screenshots/portal-home.jpg)

Shows the children you support, total given, gifts made, last gift, a 12-month chart and recent activity.

### 8.3 Discover children

![Discover children](screenshots/portal-discover.jpg)

Browse the children who still need a sponsor and press **Sponsor** to give.

### 8.4 My sponsored children and letters

![My sponsored children](screenshots/portal-children.jpg)

Open a child to read updates and school progress the Ministry has shared, and to **write a letter** (up to 5 a day). Our team reads each letter and passes it on; you receive an email and see "Delivered" when it has been handed over.

### 8.5 Sponsorship programmes, payments and receipts

![Sponsorship programmes](screenshots/portal-programmes.jpg)

![Contributions and payments](screenshots/portal-payments.jpg)

![Reports and receipts](screenshots/portal-receipts.jpg)

**Contributions & payments** lists every gift with its status (pending and failed gifts are shown but not counted). **Reports & receipts** lists your confirmed gifts by year with a **Receipt** download for each, and a **Yearly statement** for your own records.

### 8.6 Notifications and profile

![Notifications](screenshots/portal-notifications.jpg)

Choose which updates reach you by email. Emails never contain a child's name or photo — sign in to the portal to read the details.

![Profile](screenshots/portal-profile.jpg)

Change your name, phone, country and password in **My profile**.

---

## 9. Questions and problems

| Problem | What to do |
| --- | --- |
| I cannot sign in to the dashboard | Check caps lock. After five wrong tries wait 15 minutes, or ask an administrator to reset your password. |
| I cannot see a menu item | Your role does not include it. Ask an administrator (§1). |
| My change is not on the website | Is it **Published** (not Draft)? Reload the page; changes appear within moments. |
| A translation is missing | Visitors see English until you add it — change **Writing in** in the Publishing box and save the translation. |
| A donor says they paid but the gift is *pending* | Open the donation → **Verify with provider**. Mobile-money requests not approved within 30 minutes become *failed*. |
| A donor did not get a receipt | Open the donation → **Resend receipt**; check the email address. |
| A card gift must be refunded | Donation → **Actions → Issue refund** (§5.3). If it was refunded directly in Stripe, record it with **Change status**. |
| A sponsor cannot sign in | Check their account is active (Sponsors → open sponsor); use **Send invitation**. |
| The page looks wrong on my phone | Reload; if it persists tell the administrator which page and phone model. |

### Glossary

| Term | Meaning |
| --- | --- |
| Reference | The code on a gift, such as `CMP-261221-7GPWQ` |
| Receipt number | Sequential number of a confirmed gift, such as R-000123 |
| Paypack | The service that collects MTN and Airtel mobile money |
| Stripe | The service that takes card payments |
| Settlement | A payout from Paypack or Stripe to the Ministry's bank account |
| Reconciliation | Matching settlement lines to recorded gifts |
| In-kind gift | Goods (not money) offered to the Ministry |
| General sponsorship fund | Gifts for "Sponsor a student" not tied to one child, allocated by staff |
| Consent | The guardian's agreement to publish a child's page |
| Outbox | The queue of emails and SMS waiting to be sent |
