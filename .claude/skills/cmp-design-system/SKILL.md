---
name: cmp-design-system
description: CMP Ministries UI design system — colour tokens, typography, spacing, layout, component catalogue and visual rules for the public site and admin. Use before building or restyling any page, section or component in apps/web, or when picking colours, fonts, spacing, cards, buttons or icons.
---

# CMP design system

A warm, trustworthy charity look: big real photos of students and communities,
calm colour, and one strong call to action — **Donate** — on every screen.

All tokens live in `apps/web/src/app/globals.css` under `@theme`. Never use raw
hex values or arbitrary Tailwind values (`bg-[#123456]`) in components — add a
token instead.

## Colour tokens

| Token | Tailwind class | Use |
| --- | --- | --- |
| `brand-*` (navy `#06264A` = 700) | `bg-brand-700`, `text-brand-700` | Navy headings, links, active nav, primary buttons, footer (`brand-900`) |
| `accent-*` (orange `#F58200` = 500) | `bg-accent-500 text-ink-950` | **Donate** buttons (orange with navy text = 5.8:1), selected options and accent icons. Orange text on white uses `accent-700`; white text on orange needs `bg-accent-700` |
| `accent-500` | `text-accent-500` | Decoration: icons, progress bars, quote marks — never body text on white |
| `ink-*` (cool navy-grey, 50–950) | `text-ink-900` | Navy headings (`ink-900` = `#06264A`); `ink-600/700` body text; `ink-100` borders (`#E5E7EB`) |
| `sand-*` | `bg-sand-50`, `bg-sand-100` | `sand-50` is the off-white page background (`#FAFAFA`); white is for cards, the impact band and the footer |
| `sky-*` (pale blue `#EAF2FC`) | `bg-sky-50` | Informational panels and the testimonial band |
| `success` / `warning` / `danger` | `text-success` | Statuses and form errors — keep these distinct from the orange call to action |

Contrast rule: text must reach WCAG AA (4.5:1, or 3:1 for 24px+ text). White on
`accent-500` fails (2.6:1) — orange buttons carry navy `ink-950` text. Use
`bg-accent-700` when white text is required.

## Typography

- One family, DM Sans (as in the design reference), for `font-display` and `font-sans`. Headings `font-semibold`, tight tracking.
- Body: 16px base, `leading-relaxed` for long text.
- Scale: hero `text-4xl sm:text-5xl lg:text-6xl`, section title `text-3xl sm:text-4xl`, card title `text-lg`.
- Dashboard (`/admin`) uses only five fluid sizes from `globals.css`, never `text-xs`…`text-4xl`:
  `text-caption` 12px (badges, meta) · `text-body` 14→15px (everything else) · `text-title` 16→18px (panel titles) ·
  `text-heading` 22→28px (page title) · `text-metric` 24→32px (stat numbers). They grow with screen width on their own; no `sm:` size overrides.
- DM Sans (latin + latin-ext) covers French accents. Keep headings short — Kinyarwanda and French run ~30% longer than English.

## Layout and spacing

- 8-point scale only (`p-2`, `p-4`, `p-6`, `p-8`, `gap-6`, …).
- Page width: `<Container>` (max-w-7xl, `px-4 sm:px-6 lg:px-8`).
- Vertical rhythm: `<Section>` gives `py-16 sm:py-24`; the default `tone="page"` lets the off-white body show; pass `"white" | "sky" | "ink"` for a band.
- Breakpoints: mobile first; design at 360px, then `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Radius: `rounded-xl` cards, `rounded-lg` buttons and inputs, `rounded-full` pills/avatars.
- Shadows: `shadow-card` at rest, `shadow-card-hover` on hover. No other shadows.

## Component catalogue (`apps/web/src/components`)

| Folder | Components |
| --- | --- |
| `ui/` | `Button`, `ButtonLink`, `Container`, `Section`, `SectionHeading`, `Badge`, `IconBadge`, `LocalizedLink`, `ProgressBar` |
| `layout/` | `SiteHeader`, `MobileNav`, `LanguageSwitcher`, `SiteFooter`, `Logo` |
| `sections/` | `PageHero`, `HomeHero`, `FocusAreas`, `ImpactStats`, `LatestNews`, `TestimonialBand`, `WaysToGive`, `PartnersStrip`, `CtaBand` |
| `cards/` | `ProgrammeCard`, `NewsCard`, `EventCard`, `StoryCard`, `TestimonialCard` |
| `motion/` | `Reveal`, `Stagger`, `StaggerItem`, `CountUp` — see `cmp-motion` |
| `gallery/` | `GalleryGrid` (animated filters), `Lightbox` (keyboard ←/→/Esc) |
| `forms/` | `Field`, `ContactForm`, `NewsletterForm` (server actions in `src/actions` / route `actions.ts`) |

Reuse before you create. If a new component is needed, put it in the folder
that matches its role and keep it under ~80 lines.

## Visual rules

1. Every page starts with `PageHero`, except Home which uses `HomeHero` (centred) followed by `HighlightCards`, three numbered panels that overlap the hero's bottom. Both heroes use `HeroBackdrop`: photo + navy overlay, straight bottom edge. Heroes carry `data-hero` and `-mt-20`, so they slide under the header. `PageHero` shows the breadcrumb trail above its title; pages without a hero get the white `BreadcrumbBar` from the layout instead (it hides itself via the `has-hero:` variant). New URL segments need a label in `breadcrumbLabels` (`config/navigation.ts`).
1. Section rhythm follows the reference: small wide-tracked eyebrow, large semibold title, off-white page with white bordered cards. Groups of items (highlights, focus areas, values, stories) sit in one `rounded-3xl` bordered card split by 1px rules (`gap-px bg-ink-100`).
2. Every link to `/donate` opens the site-wide `DonateModal` (Give money: the 3-step `DonationWizard`; Give a gift: `GiftForm`), starting from the link's `?purpose=`/`?frequency=`; `#in-kind` opens the gift tab. Keep Donate calls to action as plain links to `/donate` so they work without JavaScript.
2. The header is sticky, with links grouped into menus (About Us, Projects, Media, then Contact; see `config/navigation.ts`). On pages with a `data-hero` it starts transparent with white links and a white logo (the `over-hero:` variant in `globals.css`), and turns white once the page scrolls. The orange **Donate Now** button stays visible on mobile next to the menu button.
3. Card anatomy: image (aspect 16/10, `object-cover`) → title (`font-display`, ink-900) → 2-line summary (`line-clamp-2`, ink-600) → "Read more →" link with a navy arrow. Cards are bordered (`rounded-2xl border p-3`) with the photo inset.
4. Icons: `lucide-react`, 20–24px, inside an `IconBadge` (tinted circle) for focus areas and ways to give.
5. Photos: `next/image` with real `sizes`; hero images get `priority`. Every image needs meaningful `alt`.
6. Only show students' photos and stories where publish consent is recorded.
7. Footer is navy (`bg-brand-900`, light text, white logo via `<Logo tone="light" />`): a newsletter form, then four columns (brand + mission + verse, Explore, Get involved, Contact & connect).
8. Focus states: visible `focus-visible:ring-2 ring-brand-500 ring-offset-2` on every interactive element.

## Logo

`/public/brand/cmpi-logo.png` (Comfort My People International: orange sun, blue lettering, transparent
background, made from the logo on comfortmypeople.org) and `cmpi-logo-light.png` (all white) for dark
backgrounds. Render it through `<Logo />` (`tone="light"` on the footer), with no background or chip behind it.
The header shows it white while it floats over a hero photo; never recolour it anywhere else.
