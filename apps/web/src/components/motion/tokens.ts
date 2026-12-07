/** Shared animation timing — see .claude/skills/cmp-motion */
export const duration = { fast: 0.2, base: 0.5, slow: 0.8 } as const;

export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

export const stagger = 0.08;

/** Reveal once, slightly before the element is fully on screen. */
export const revealViewport = { once: true, margin: "-80px" } as const;
