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

const text = (max: number) => z.string().trim().max(max).default("");
const nullableInt = (min: number, max: number) =>
  z.union([z.coerce.number().int().min(min).max(max), z.literal(""), z.null()]).optional().transform((v) => (v === "" || v === undefined || v === null ? null : v));

/** A student profile as staff edit it. The monthly amount is in whole US dollars. */
export const studentSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the child's name.").max(120),
  school: text(160),
  className: text(60),
  location: text(160),
  birthYear: nullableInt(1990, 2030),
  /** YYYY-MM-DD. When given, the birth year follows it. */
  dateOfBirth: z.union([z.iso.date("Use a date like 2012-01-31."), z.literal(""), z.null()]).optional()
    .refine((v) => !v || (v >= "1990-01-01" && v <= "2030-12-31"), "Enter a birth date between 1990 and 2030.")
    .transform((v) => v || null),
  gender: z.enum(["", "F", "M"]).default(""),
  /** Family details are for staff only and are never shown on the public page. */
  fatherName: text(120),
  motherName: text(120),
  siblings: nullableInt(0, 30),
  familyInfo: text(2000),
  /** Shown publicly (full name) once the guardian has consented. */
  favoriteSubject: text(80),
  favoriteColour: text(80),
  favoriteFood: text(80),
  favoriteGame: text(80),
  dream: text(120),
  background: text(4000),
  monthlyAmountUsd: z.coerce.number().min(1, "Enter the monthly amount in US dollars.").max(100_000),
  consent: z.boolean().default(false),
  published: z.boolean().default(false),
});

export type StudentInput = z.infer<typeof studentSchema>;

/** Columns of the Excel template, in order. The importer reads columns by their heading, so a sheet with
 * extra columns (like a CMPI number, which the system assigns itself), a different order or blank rows above the heading also works. */
export const importColumns = [
  "Names",
  "DOB",
  "Gender",
  "Father name",
  "Mother name",
  "Siblings",
  "Family information",
  "School grade",
  "Favorite subject",
  "Favorite colour",
  "Favorite food",
  "Favorite game",
  "Dream",
] as const;

/** Optional extra columns the importer also understands. */
export const optionalImportColumns = ["School", "Location", "Family background", "Monthly amount (USD)", "Guardian consent (yes/no)"] as const;

/** What staff forms pre-fill as a child's monthly sponsorship, in US dollars. */
export const DEFAULT_MONTHLY_USD = 40;
