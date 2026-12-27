import { z } from "zod";

/** Lifecycle of a sponsorship agreement. Archived and cancelled agreements stay for history. */
export const sponsorshipStatuses = ["pending", "active", "paused", "completed", "cancelled", "archived"] as const;
export type SponsorshipStatus = (typeof sponsorshipStatuses)[number];

export const sponsorshipFrequencies = ["monthly", "once"] as const;
export type SponsorshipFrequency = (typeof sponsorshipFrequencies)[number];

export const sponsorshipCurrencies = ["USD", "RWF"] as const;
export type SponsorshipCurrency = (typeof sponsorshipCurrencies)[number];

/** Payment health derived from the donations attached to an agreement (never a stored duplicate). */
export const paymentStatuses = ["paid", "due", "overdue", "past_due", "pending", "failed", "none"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const sponsorTypes = ["all", "registered", "guest"] as const;
export type SponsorTypeFilter = (typeof sponsorTypes)[number];

export const sponsorStatusFilters = ["all", "active", "pending", "inactive", "archived"] as const;
export type SponsorStatusFilter = (typeof sponsorStatusFilters)[number];

const optionalText = (max: number) =>
  z.union([z.string().trim().max(max), z.literal(""), z.null()]).optional().transform((value) => value || null);

/** A manual sponsorship agreement created/edited by staff. Amounts are integer minor units. */
export const sponsorshipInputSchema = z.object({
  sponsorId: z.uuid("Choose a sponsor."),
  studentId: z.uuid("Choose a child."),
  amountMinor: z.coerce.number().int("Enter an amount in minor units.").min(1, "Enter an amount."),
  currency: z.enum(sponsorshipCurrencies).default("USD"),
  frequency: z.enum(sponsorshipFrequencies).default("monthly"),
  status: z.enum(sponsorshipStatuses).default("active"),
  startedAt: z.union([z.coerce.date(), z.literal(""), z.null()]).optional().transform((value) => (value instanceof Date ? value : null)),
  nextPaymentAt: z.union([z.coerce.date(), z.literal(""), z.null()]).optional().transform((value) => (value instanceof Date ? value : null)),
  notes: optionalText(2000),
});

export const sponsorshipUpdateSchema = sponsorshipInputSchema
  .omit({ sponsorId: true, studentId: true })
  .partial()
  .extend({ status: z.enum(sponsorshipStatuses).optional() });

export type SponsorshipInput = z.infer<typeof sponsorshipInputSchema>;
export type SponsorshipUpdate = z.infer<typeof sponsorshipUpdateSchema>;

export const sponsorInputSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  email: z.union([z.email("Enter a valid email.").trim().toLowerCase(), z.literal(""), z.null()]).optional().transform((value) => value || null),
  phone: optionalText(40),
  country: optionalText(80),
  locale: z.string().trim().max(10).optional().transform((value) => value || "en"),
  organization: optionalText(160),
  notes: optionalText(2000),
});

export const sponsorUpdateSchema = sponsorInputSchema.partial().extend({
  active: z.boolean().optional(),
  archived: z.boolean().optional(),
});

export type SponsorInput = z.infer<typeof sponsorInputSchema>;

export const sponsorshipStatusLabels: Record<SponsorshipStatus, string> = {
  pending: "Pending",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  cancelled: "Cancelled",
  archived: "Archived",
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  paid: "Paid",
  due: "Due",
  overdue: "Overdue",
  past_due: "Past due",
  pending: "Pending",
  failed: "Failed",
  none: "No payment yet",
};
