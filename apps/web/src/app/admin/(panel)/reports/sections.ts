import { currencies, toMinor, type Currency } from "@cmp/shared/donations/config";
import type { ReportTableRow } from "@/lib/api-types";
import { formatDate } from "@/lib/format";
import { formatGiftUsd, usdMinor } from "../donations/format";
import { longDate, methodLabels, purposeLabels } from "../giving-labels";

/** How one view of a report is shown. The API filters and pages the rows; `cells` words one of them. */
export type ReportView = {
  label: string;
  description?: string;
  /** True when the From / To, channel and purpose filters change the figures. */
  dated?: boolean;
  /** True when the rows have a name to search for. */
  searchable?: boolean;
  /** The choices of the Status filter, where the view has one. */
  statuses?: string[];
  /** The first column is text; `numeric` columns are right-aligned. */
  columns: Array<{ label: string; numeric?: boolean }>;
  cells: (row: ReportTableRow) => string[];
};

export type ReportSection = { title: string; views: Record<string, ReportView> };

const usd = (cents = 0) => formatGiftUsd(cents, "USD");
const when = (at: string | null) => (at ? longDate(at) : "—");
const percentOf = (part: number, whole: number) => (whole > 0 ? `${Math.min(100, Math.round((part / whole) * 100))}%` : "—");
const latestGift = { label: "Latest gift (date & time)" };

/** Confirmed cash grouped one way: a name, how many gifts, their total in USD and when the last one arrived. */
function breakdown(label: string, column: string, name: (row: ReportTableRow) => string, extra: Partial<ReportView> = {}): ReportView {
  return {
    label,
    dated: true,
    columns: [{ label: column }, { label: "Gifts", numeric: true }, { label: "Total (USD)", numeric: true }, latestGift],
    cells: (row) => [name(row), String(row.gifts), usd(row.total), when(row.at)],
    ...extra,
  };
}

const children: ReportView = {
  label: "Sponsored children",
  description: "All time, in USD: direct gifts plus money allocated from the fund.",
  searchable: true,
  statuses: ["Fully funded", "Partly funded", "Not yet funded"],
  columns: [{ label: "Child" }, { label: "Status" }, { label: "Gifts", numeric: true }, { label: "From fund", numeric: true }, { label: "Goal", numeric: true }, { label: "%", numeric: true }, latestGift],
  cells: (row) => [row.name ?? "", row.status ?? "", usd(row.gifts), usd(row.allocated), usd(Number(row.goal)), percentOf((row.gifts ?? 0) + (row.allocated ?? 0), Number(row.goal)), when(row.at)],
};

function progressCells(row: ReportTableRow): string[] {
  const currency = (row.currency && row.currency in currencies ? row.currency : "USD") as Currency;
  const goal = Number(row.goal) ? usdMinor(toMinor(Number(row.goal), currency), currency) : 0;
  return [row.name ?? "", row.status ?? "", row.ends ? formatDate(row.ends, "en") : "—", String(row.gifts), usd(row.total), goal ? usd(goal) : "—", percentOf(row.total ?? 0, goal), when(row.at)];
}

const campaignProgress: ReportView = {
  label: "Campaign progress",
  description: "All confirmed gifts since each campaign started. Mobile money is converted at the published rate.",
  searchable: true,
  statuses: ["Published", "Draft"],
  columns: [{ label: "Campaign" }, { label: "Status" }, { label: "Ends" }, { label: "Gifts", numeric: true }, { label: "Raised", numeric: true }, { label: "Goal", numeric: true }, { label: "%", numeric: true }, latestGift],
  cells: progressCells,
};

const inKind: ReportView = {
  label: "In-kind gifts",
  description: "All time. Estimated values are not cash.",
  columns: [{ label: "Status" }, { label: "Gifts", numeric: true }, { label: "Received qty", numeric: true }, { label: "Estimated (USD)", numeric: true }, { label: "Latest offer (date & time)" }],
  cells: (row) => [row.key ?? "", String(row.gifts), String(row.received), formatGiftUsd(row.estimated ?? 0, "RWF"), when(row.at)],
};

/** Keyed by the address: /admin/reports/<key>. With the Summary these are the four report pages in the menu. */
export const reportSections: Record<string, ReportSection> = {
  donations: {
    title: "Donations",
    views: {
      months: breakdown("By month", "Month", (row) => row.key ?? "—"),
      channels: breakdown("By channel", "Channel", (row) => methodLabels[row.key ?? ""] ?? row.key ?? "—"),
      purposes: breakdown("By purpose", "Purpose", (row) => purposeLabels[row.key ?? ""] ?? row.key ?? "—"),
      campaigns: breakdown("By campaign", "Campaign", (row) => row.name ?? "—", { searchable: true }),
      donors: breakdown("Top donors", "Donor", (row) => row.name ?? "—", { searchable: true }),
    },
  },
  children: { title: "Children", views: { children } },
  campaigns: { title: "Campaigns & in-kind", views: { progress: campaignProgress, "in-kind": inKind } },
};

/** The view named in the address, or the section's first one. */
export function pickView(section: ReportSection, id: string | undefined): [string, ReportView] {
  const key = id && Object.hasOwn(section.views, id) ? id : Object.keys(section.views)[0];
  return [key, section.views[key]];
}
