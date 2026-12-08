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
| `brand-*` (logo green, 50–900) | `bg-brand-700`, `text-brand-700` | Links, icons, active nav, secondary buttons |
| `accent-*` (warm orange, 50–700) | `bg-accent-600` | **Donate** buttons only (`accent-600` = AA with white text) |
| `accent-500` | `text-accent-500`, `bg-accent-500` | Decoration only: icons, progress bars, quote marks — never body text |
| `ink-*` (deep navy, 50–950) | `text-ink-900`, `bg-ink-900` | Headings, body text, footer, dark hero overlays |
| `sand-*` | `bg-sand-50`, `bg-sand-100` | Alternating section backgrounds |
| `sky-*` (pale blue) | `bg-sky-50` | Testimonial band (matches the mockups) |
| `success` / `warning` / `danger` | `text-success` | Statuses and form errors |

Contrast rule: text must reach WCAG AA (4.5:1, or 3:1 for 24px+ text). White on
`accent-500` fails — that is why buttons use `accent-600`.

## Typography

- Headings: `font-display` (Plus Jakarta Sans, 700–800), tight tracking.
- Body: `font-sans` (Inter), 16px base, `leading-relaxed` for long text.
- Scale: hero `text-4xl sm:text-5xl lg:text-6xl`, section title `text-3xl sm:text-4xl`, card title `text-lg`.
- Dashboard (`/admin`) uses only five fluid sizes from `globals.css`, never `text-xs`…`text-4xl`:
  `text-caption` 12px (badges, meta) · `text-body` 14→15px (everything else) · `text-title` 16→18px (panel titles) ·
  `text-heading` 22→28px (page title) · `text-metric` 24→32px (stat numbers). They grow with screen width on their own; no `sm:` size overrides.
- Both fonts include full French accents. Keep headings short — Kinyarwanda and French run ~30% longer than English.

## Layout and spacing

- 8-point scale only (`p-2`, `p-4`, `p-6`, `p-8`, `gap-6`, …).
- Page width: `<Container>` (max-w-7xl, `px-4 sm:px-6 lg:px-8`).
- Vertical rhythm: `<Section>` gives `py-16 sm:py-24`; pass `tone="sand" | "sky" | "white" | "ink"` for the background.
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

1. Every page starts with `PageHero`, except Home which uses `HomeHero`. Both use `HeroBackdrop`: photo + neutral **black** opacity overlay (not navy) + a curved bottom edge (`WaveEdge`). Pass `edgeColorClass` matching the next section's background (default `text-white`).
1. Curved edges: `WaveEdge` with `placement="bottom"` inside heroes, `placement="above"` on the footer. Don't add straight hard cuts between a photo band and the next section.
2. The header is sticky; the orange **Donate Now** button stays visible on mobile next to the menu button.
3. Card anatomy: image (aspect 16/10, `object-cover`) → title (`font-display`, ink-900) → 2-line summary (`line-clamp-2`, ink-600) → orange "Read more →" link.
4. Icons: `lucide-react`, 20–24px, inside an `IconBadge` (tinted circle) for focus areas and ways to give.
5. Photos: `next/image` with real `sizes`; hero images get `priority`. Every image needs meaningful `alt`.
6. Only show students' photos and stories where publish consent is recorded.
7. Footer is `bg-ink-900` with four columns: brand + mission, Explore, Get involved, Contact & connect.
8. Focus states: visible `focus-visible:ring-2 ring-brand-500 ring-offset-2` on every interactive element.

## Logo

`/public/brand/comfort-my-people-logo.png` (and `-light` for dark backgrounds; transparent
background). Render it through `<Logo />`,
with no background or chip behind it. Never invert or recolour it.
