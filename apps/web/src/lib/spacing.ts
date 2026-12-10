/**
 * Shared spacing rhythm. Prefer scalable rem-based Tailwind spacing and responsive variants.
 * Keep intentional exceptions local and explain why.
 */
export const spacing = {
  /** Full-width page sections. */
  sectionY: "py-16 sm:py-24",
  /** Space below a section heading. */
  sectionHeadingMargin: "mb-8 sm:mb-12",
  /** Gaps inside section headings. */
  sectionHeadingGap: "gap-4",
  /** Space inside shared cards and panels. */
  panelPadding: "p-4 sm:p-6",
  /** Shared panel header spacing. */
  panelHeaderMargin: "mb-4",
  /** Forms and fields. */
  formPadding: "p-4 sm:p-8",
  formGroupGap: "gap-4",
  formSectionSpace: "space-y-6",
  formFieldGap: "gap-2",
  formFieldMargin: "mb-2",
  formInlineGap: "gap-3",
  formActionsMargin: "mt-8",
  /** Compact inline clusters. */
  inlineGap: "gap-2",
} as const;
