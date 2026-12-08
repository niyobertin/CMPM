import { z } from "zod";

/** What a child's sponsorship pays for. Amounts are in RWF. */
export const needCategories = ["school_fees", "materials", "uniform", "food", "health", "other"] as const;
export type NeedCategory = (typeof needCategories)[number];

export const needLabels: Record<NeedCategory, string> = {
  school_fees: "School fees",
  materials: "School materials",
  uniform: "Uniform & shoes",
  food: "Food",
  health: "Health",
  other: "Other",
};

export type Need = { category: NeedCategory; label: string; amount: number };

export const fundingStatuses = ["needs_sponsor", "partial", "funded"] as const;
export type FundingStatus = (typeof fundingStatuses)[number];

/** needs_sponsor = nothing received yet; partial = some; funded = goal reached. */
export function fundingStatus(received: number, goal: number): FundingStatus {
  if (received <= 0) return "needs_sponsor";
  return goal > 0 && received >= goal ? "funded" : "partial";
}

export const needSchema = z.object({
  category: z.enum(needCategories),
  label: z.string().trim().max(120).default(""),
  amount: z.coerce.number().int().min(0).max(100_000_000),
});

/** A student profile as staff edit it. */
export const studentSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the child's name.").max(120),
  school: z.string().trim().max(160).default(""),
  className: z.string().trim().max(60).default(""),
  location: z.string().trim().max(160).default(""),
  birthYear: z.union([z.coerce.number().int().min(1990).max(2030), z.literal("")]).optional().transform((v) => (v === "" || v === undefined ? null : v)),
  background: z.string().trim().max(4000).default(""),
  needs: z.array(needSchema).max(20).default([]),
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
  "School fees (RWF)",
  "School materials (RWF)",
  "Uniform & shoes (RWF)",
  "Food (RWF)",
  "Health (RWF)",
  "Other needs (RWF)",
  "Guardian consent (yes/no)",
] as const;
