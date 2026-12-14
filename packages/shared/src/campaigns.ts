/** Where a campaign stands, from its optional start and end dates (whole days, YYYY-MM-DD, in Kigali time). */
export type CampaignStatus = "upcoming" | "active" | "completed";

/** The groups in the Campaigns menu; "all" lists every published campaign. */
export const campaignFilters = ["all", "active", "upcoming", "completed", "emergency"] as const;
export type CampaignFilter = (typeof campaignFilters)[number];

export function campaignStatus(dates: { startsOn?: string; endsOn?: string }, today: string): CampaignStatus {
  if (dates.endsOn && dates.endsOn < today) return "completed";
  if (dates.startsOn && dates.startsOn > today) return "upcoming";
  return "active";
}

/** Emergency appeals are the flagged campaigns that are still open or coming up; the other groups match their status. */
export function inCampaignFilter(filter: CampaignFilter, status: CampaignStatus, emergency: boolean): boolean {
  if (filter === "all") return true;
  if (filter === "emergency") return emergency && status !== "completed";
  return status === filter;
}
