---
name: cmp-motion
description: Animation rules and ready-made motion components for the CMP Ministries site (motion/react + Tailwind). Use whenever adding scroll reveals, hero entrances, counters, hover effects, carousels, lightboxes, menus or page transitions, or when an animation feels janky or ignores reduced-motion.
---

# CMP motion

Library: `motion` (import from `motion/react`). Components live in
`apps/web/src/components/motion/`. Motion should feel calm and caring — soft
fades and short rises, never bouncy or flashy.

## Use the existing primitives first

| Need | Use |
| --- | --- |
| Fade/rise a block when it scrolls into view | `<Reveal>` (`delay`, `y` props) |
| Cards appearing one after another | `<Stagger>` wrapping `<StaggerItem>`s |
| Animated numbers (impact stats) | `<CountUp value={1200} suffix="+" />` |
| Hover lift on cards | CSS: `transition hover:-translate-y-1 hover:shadow-card-hover` |
| Image zoom on card hover | CSS: `group-hover:scale-105 transition-transform duration-500` |
| Menus, drawers, lightbox, filters | `AnimatePresence` + `motion.div` (see `MobileNav`, gallery `Lightbox`) |

They are client components, but they accept server-rendered children, so pages
stay Server Components: `<Reveal><ServerThing /></Reveal>`.

## Timing tokens (`src/components/motion/tokens.ts`)

- `duration.fast` 0.2s (hover, taps) · `duration.base` 0.5s (reveals) · `duration.slow` 0.8s (hero)
- `ease.out` `[0.22, 1, 0.36, 1]` for entrances; `ease.inOut` for loops.
- Stagger children by 0.08s; never stagger more than ~6 items visibly.
- Reveal offset: 24px rise. Never animate more than 40px.

## Rules

1. **Reduced motion:** `MotionProvider` sets `reducedMotion="user"`, so transforms are dropped automatically. For CSS animations, use the `motion-safe:` variant.
2. **Only animate `transform` and `opacity`.** Never animate width, height, top/left or box-shadow in JS — it janks on low-end Android.
3. **Animate once.** Scroll reveals use `viewport={{ once: true, margin: "-80px" }}`.
4. **Content must be readable without JS.** Do not hide above-the-fold text behind animations that start at `opacity: 0` unless it is the hero entrance, which finishes within 0.8s.
5. **No layout shift:** reserve space for images (`fill` + aspect box, or width/height).
6. **Keep client islands small.** Wrap the moving piece, not the whole page.
7. **One hero moment per page.** Hero: slow Ken Burns zoom on the photo (CSS `animate-ken-burns`), headline + buttons staggered in.
8. Counters start when visible and finish in ~1.6s; format with the current locale.

## Recipe: new animated component

```tsx
"use client";
import { motion } from "motion/react";
import { duration, ease } from "./tokens";

export function FadeIn({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: duration.base, ease: ease.out }}
    >
      {children}
    </motion.div>
  );
}
```

Check: works with `prefers-reduced-motion: reduce`, no console hydration warnings,
smooth at 4× CPU throttle in DevTools.
