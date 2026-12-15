import type { EntryStatus, MessageStatus, Role } from "@cmp/shared/enums";
import type { LocalizedText } from "@cmp/shared/localized";

/** Shapes returned by the API (dates arrive as ISO strings). */
export type AdminEntry = {
  id: string;
  type: string;
  slug: string;
  status: EntryStatus;
  sortOrder: number;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type MediaItem = { id: string; url: string; alt: LocalizedText; width: number | null; height: number | null; createdAt: string; usedBy?: number };

export type ContactMessage = { id: string; name: string; email: string; phone: string | null; subject: string; message: string; locale: string; status: MessageStatus; createdAt: string };

export type Subscriber = { id: string; email: string; locale: string; active: boolean; createdAt: string };

export type StaffAccount = { id: string; name: string; email: string; role: Role; active: boolean; lastLoginAt: string | null; createdAt: string };

export type AuditRow = { id: string; action: string; entity: string; summary: string; createdAt: string; userName: string | null };

export type DashboardSummary = {
  content: Record<string, { published: number; draft: number }>;
  newMessages: number | null;
  subscribers: number | null;
};

export type Donor = { id: string; type: string; name: string; organization: string | null; email: string | null; phone: string | null; locale: string };

/** Totals over every donation matching the filters (GET /admin/donations/summary). */
export type DonationSummary = {
  count: number;
  received: { currency: string; totalMinor: number; count: number }[];
  /** Confirmed donations in any currency. */
  successful: number;
  pending: number;
  failed: number;
  /** Different donors behind the confirmed gifts. */
  donors: number;
  /** Confirmed test gifts, left out of every total above. */
  testSuccessful: number;
};

export type DonationRow = {
  id: string;
  reference: string;
  amountMinor: number;
  currency: string;
  purpose: string;
  campaignSlug: string | null;
  /** The child this gift is for, when it was given from a child's page. */
  studentId: string | null;
  frequency: string;
  anonymous: boolean;
  method: string;
  status: import("@cmp/shared/enums").DonationStatus;
  provider: string;
  providerReference: string | null;
  payerPhone: string | null;
  /** ISO country of the mobile money number (RW, UG…). */
  payerCountry?: string | null;
  message: string | null;
  locale: string;
  receiptNumber: number | null;
  isTest: boolean;
  confirmedAt: string | null;
  createdAt: string;
  donor: Donor;
};

export type DonationDetail = DonationRow & {
  events: { id: string; status: string; source: string; note: string | null; createdAt: string }[];
  notifications: { id: string; channel: string; status: string; recipient: string }[];
  receiptToken: string;
};

export type GiftRow = {
  id: string;
  reference: string;
  category: string;
  description: string;
  quantity: number;
  unit: string;
  estimatedValueMinor: number | null;
  currency: string;
  intendedFor: string | null;
  delivery: string;
  status: import("@cmp/shared/enums").GiftStatus;
  receivedQuantity: number;
  createdAt: string;
  donor: Donor;
};

export type GiftDetail = GiftRow & {
  events: { id: string; status: string; note: string | null; createdAt: string }[];
  distributions: { id: string; quantity: number; recipient: string; distributedOn: string; note: string | null }[];
  distributed: number;
  remaining: number;
};

export type ReportRow = { key: string | null; currency: string; total: string; count: string };

export type Report = {
  from: string | null;
  to: string | null;
  totals: ReportRow[];
  byMonth: ReportRow[];
  byMethod: ReportRow[];
  byPurpose: ReportRow[];
  byCampaign: ReportRow[];
  /** All-time confirmed cash per campaign, for progress against the goal. */
  campaignTotals: ReportRow[];
  gifts: { key: string; count: string; estimated: string; received: string }[];
  pendingCount: number;
  byDonor: ReportRow[];
  byStudent: { key: string; goal: string; gifts: string; allocated: string }[];
};

export type StudentRow = {
  id: string;
  code: string;
  fullName: string;
  school: string;
  className: string;
  location: string;
  birthYear: number | null;
  /** YYYY-MM-DD. */
  dateOfBirth: string | null;
  gender: string;
  /** Family details are for staff only. */
  fatherName: string;
  motherName: string;
  siblings: number | null;
  familyInfo: string;
  favoriteSubject: string;
  favoriteColour: string;
  favoriteFood: string;
  favoriteGame: string;
  dream: string;
  background: string;
  /** Monthly sponsorship amount, in USD cents. */
  goalMinor: number;
  photoUrl: string | null;
  consent: boolean;
  published: boolean;
  createdAt: string;
  funding: { received: number; donations: number; status: import("@cmp/shared/sponsorship").FundingStatus };
};

export type StudentList = {
  students: StudentRow[];
  stats: { total: number; needsSponsor: number; partial: number; funded: number; published: number; receivedUsd: number; monthlyUsd: number };
  generalFund: { currency: string; total: number; donations: number }[];
};

export type StudentDetail = StudentRow & {
  updates: { id: string; title: string; body: string; createdAt: string }[];
  contributions: DonationRow[];
};

export type StudentRecords = {
  allocations: { id: string; amountMinor: number; note: string; createdAt: string }[];
  progress: { id: string; term: string; average: string | null; position: string; attendance: string; comment: string; createdAt: string }[];
  documents: { id: string; name: string; kind: string; contentType: string; size: number; createdAt: string }[];
  fundAvailableRwf: number;
};

export type SettlementRow = {
  id: string;
  provider: string;
  bank_reference: string;
  settled_on: string;
  currency: string;
  gross_minor: number;
  fees_minor: number;
  net_minor: number;
  items: number;
  linked: number;
  lines_total: number;
};

export type SettlementDetail = {
  id: string;
  provider: string;
  bankReference: string;
  settledOn: string;
  currency: string;
  grossMinor: number;
  feesMinor: number;
  netMinor: number;
  note: string;
  linesTotal: number;
  difference: number;
  items: {
    id: string;
    externalReference: string;
    amountMinor: number;
    feeMinor: number;
    status: "matched" | "amount_differs" | "no_donation";
    donation: { id: string; reference: string; amountMinor: number; status: string } | null;
  }[];
};

export type OutstandingRow = { id: string; reference: string; provider: string; provider_reference: string | null; amount_minor: number; currency: string; confirmed_at: string };

export type NewsletterCampaignRow = { id: string; subject: string; body: string; locale: string; status: string; recipients: number; delivered: number; failed: number; createdAt: string; sentAt: string | null; sentBy: string | null };
