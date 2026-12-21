# Handover pack (CMPM-22)

For the Ministry staff who will run the platform, and for whoever maintains it.

## The handover volumes (start here)

| Volume | Document | PDF | For |
| --- | --- | --- | --- |
| 1 | [System documentation](01-system-documentation.md) | [pdf/01-System-Documentation.pdf](pdf/01-System-Documentation.pdf) | Developers and IT: architecture, data model, security, configuration, testing |
| 2 | [User manual](02-user-manual.md) (with screenshots) | [pdf/02-User-Manual.pdf](pdf/02-User-Manual.pdf) | Everyone: website, sponsor portal, dashboard for editors, finance and administrators |
| 3 | [Installation, deployment and operations](03-installation-deployment-operations.md) | [pdf/03-Installation-Deployment-Operations.pdf](pdf/03-Installation-Deployment-Operations.pdf) | The person who installs, deploys, backs up and monitors |
| 4 | [Handover register](04-handover-register.md) | [pdf/04-Handover-Register.pdf](pdf/04-Handover-Register.pdf) | Ministry management: deliverables, accounts, open decisions, training, sign-off |
| 5 | [API reference](05-api-reference.md) | [pdf/05-API-Reference.pdf](pdf/05-API-Reference.pdf) | Developers: every endpoint and who may call it |
| Appendix | [Verification checklist](verification-checklist.md) | [pdf/06-Verification-Checklist.pdf](pdf/06-Verification-Checklist.pdf) | Acceptance testing before sign-off |
| All | | [pdf/00-CMP-Handover-Pack-Complete.pdf](pdf/00-CMP-Handover-Pack-Complete.pdf) | The complete pack in one file |

Rebuild the PDFs (and the API reference) after changing any volume: see [pdf-build/README.md](pdf-build/README.md).

## Role guides (shorter, task-focused)

| Document | For |
| --- | --- |
| [Staff guide](staff-guide.md) | Content editors: website content, children, messages |
| [Finance guide](finance-guide.md) | Finance: donations, gifts, reports, reconciliation, allocations |
| [Administrator guide](admin-guide.md) | Administrators: staff accounts, settings, audit, security |
| [Operations runbook](../operations.md) | Backups, restore, deploys, secrets |
| [Payments setup](../payments-and-sms.md) | Paypack, Stripe, optional receipt SMS |

> Where a role guide and the User Manual (volume 2) differ, the User Manual describes the dashboard as it was when this pack was written (21 December 2026).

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
