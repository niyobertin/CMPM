# Handover pack (CMPM-22)

For the Ministry staff who will run the platform, and for whoever maintains it.

| Document | For |
| --- | --- |
| [Staff guide](staff-guide.md) | Content editors: website content, children, messages |
| [Finance guide](finance-guide.md) | Finance: donations, gifts, reports, reconciliation, allocations |
| [Administrator guide](admin-guide.md) | Administrators: staff accounts, settings, audit, security |
| [Verification checklist](verification-checklist.md) | Acceptance testing before sign-off |
| [Operations runbook](../operations.md) | Backups, restore, deploys, secrets |
| [Payments setup](../payments-and-sms.md) | Paypack, Stripe, optional receipt SMS |

## Training plan (suggested: three 90-minute sessions)

1. **Everyone (60 min):** signing in, the dashboard, changing your password, roles, what the audit log records.
2. **Content editors (90 min):** news, events, programmes, testimonials, gallery, page texts, translations,
   media library; children's profiles, consent, publishing and sharing links; contact messages.
3. **Finance (90 min):** following a donation from the Donate page to the receipt; confirming card gifts;
   in-kind gifts from offer to distribution; allocations from the sponsorship fund; reports and exports;
   recording a settlement and reading the reconciliation.

Each session ends with the participants doing the matching items of the verification checklist themselves.

## Handover deliverables

- Administrator account for the Ministry (the developer's account is deactivated after sign-off).
- Access to: hosting (web + API), database backups location, Cloudinary, Paypack,
  domain/DNS, GitHub repository.
- This handover pack and a signed acceptance of the verification checklist.

## Open external dependencies

See the table at the end of [Payments setup](../payments-and-sms.md), plus: hosting and domain
(CMPM-21), official work email (CMPM-17), newsletter email service and social links (CMPM-16), Google
Business Profile (CMPM-19), and review of the French, Swahili and Kinyarwanda translations.
