import { z } from "zod";

/**
 * Sponsorship money is tracked in US dollars (cents). Card gifts arrive in USD;
 * RWF gifts (mobile money) and fund allocations are converted at one published rate.
 * TODO(client): move `RWF_PER_USD` to Settings once the ministry confirms a rate.
 */
export const RWF_PER_USD = 1_400;

/** RWF → USD cents, for mobile money gifts and allocations. */
export const usdCentsFromRwf = (rwf: number) => Math.round((rwf * 100) / RWF_PER_USD);

/** USD cents → whole RWF, shown beside the USD sponsorship amount. */
export const rwfFromUsdCents = (cents: number) => Math.round((cents / 100) * RWF_PER_USD);

export const fundingStatuses = ["needs_sponsor", "partial", "funded"] as const;
export type FundingStatus = (typeof fundingStatuses)[number];

/** needs_sponsor = nothing received yet; partial = some; funded = goal reached. */
export function fundingStatus(received: number, goal: number): FundingStatus {
  if (received <= 0) return "needs_sponsor";
  return goal > 0 && received >= goal ? "funded" : "partial";
}

/** A student profile as staff edit it. The monthly amount is in whole US dollars. */
export const studentSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the child's name.").max(120),
  school: z.string().trim().max(160).default(""),
  className: z.string().trim().max(60).default(""),
  location: z.string().trim().max(160).default(""),
  birthYear: z.union([z.coerce.number().int().min(1990).max(2030), z.literal("")]).optional().transform((v) => (v === "" || v === undefined ? null : v)),
  background: z.string().trim().max(4000).default(""),
  monthlyAmountUsd: z.coerce.number().min(1, "Enter the monthly amount in US dollars.").max(100_000),
  consent: z.boolean().default(false),
  published: z.boolean().default(false),
});

export type StudentInput = z.infer<typeof studentSchema>;

/** Columns of the Excel import template, in order. */
export const importColumns = [
  "Full name",
  "School",
  "Class",
  "Location",
  "Birth year",
  "Family background",
  "Monthly amount (USD)",
  "Guardian consent (yes/no)",
] as const;
