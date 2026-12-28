import type { Paged } from "./list-pages";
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

export type MediaItem = { id: string; url: string; kind: "image" | "video"; posterUrl: string | null; alt: LocalizedText; width: number | null; height: number | null; createdAt: string; usedBy?: number };

export type ContactMessage = { id: string; name: string; email: string; phone: string | null; subject: string; message: string; locale: string; status: MessageStatus; createdAt: string };

export type ContactReply = { id: string; subject: string; body: string; recipient: string; sentBy: string | null; createdAt: string; delivery: "queued" | "sent" | "failed"; attempts: number; error: string | null };

export type Subscriber = { id: string; email: string; locale: string; active: boolean; createdAt: string };

export type StaffAccount = { id: string; name: string; email: string; role: Role; active: boolean; lastLoginAt: string | null; createdAt: string };

export type AuditRow = { id: string; action: string; entity: string; entityId?: string | null; summary: string; createdAt: string; userName: string | null };

export type MoneyTotal = { currency: string; amountMinor: number };

export type SponsorStatus = "active" | "pending" | "inactive" | "archived";
export type AccountType = "registered" | "guest";

export type SponsorRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  locale: string;
  organization: string | null;
  notes: string | null;
  type: string;
  createdAt: string;
  archivedAt: string | null;
  accountId: string | null;
  accountType: AccountType;
  status: SponsorStatus;
  verified: boolean;
  google: boolean;
  accountActive: boolean;
  lastLoginAt: string | null;
  accountCreatedAt: string | null;
  children: number;
  activeChildren: number;
  childGifts: number;
  gifts: number;
  lastGiftAt: string | null;
  given: MoneyTotal[];
  monthlyPledges: MoneyTotal[];
  pendingAttempts: number;
  lastAttemptAt: string | null;
  activeSponsorships: number;
  pendingSponsorships: number;
};

export type SponsorStats = { total: number; registered: number; guest: number; active: number };

export type SponsorList = {
  sponsors: SponsorRow[];
  total: number;
  page: number;
  pageSize: number;
  stats: SponsorStats;
};

export type PaymentStatus = "paid" | "due" | "overdue" | "past_due" | "pending" | "failed" | "none";

export type SponsorshipRow = {
  id: string;
  reference: string;
  sponsor: { id: string; name: string; email: string | null; accountType: AccountType; accountId: string | null };
  child: { id: string; fullName: string; code: string; school: string; className: string; photoUrl: string | null };
  amountMinor: number;
  currency: string;
  frequency: string;
  status: string;
  startedAt: string | null;
  nextPaymentAt: string | null;
  lastPaymentAt: string | null;
  notes: string | null;
  createdAt: string;
  lastReminderAt: string | null;
  paymentStatus: PaymentStatus;
  paid: MoneyTotal[];
  pendingAttempts: number;
  failedAttempts?: number;
  lastAttemptAt: string | null;
};

export type SponsorshipStats = {
  total: number;
  active: number;
  pending: number;
  overdue: number;
  pastDue: number;
  monthlyByCurrency: MoneyTotal[];
  paidByCurrency: MoneyTotal[];
};

export type SponsorshipList = {
  sponsorships: SponsorshipRow[];
  total: number;
  page: number;
  pageSize: number;
  stats: SponsorshipStats;
};

export type SponsorshipDetail = {
  pages: { payments: Paged<SponsorshipDetail["payments"][number]> };
  sponsorship: SponsorshipRow;
  payments: {
    id: string;
    reference: string;
    amountMinor: number;
    currency: string;
    frequency: string;
    method: string;
    status: string;
    receiptNumber: number | null;
    confirmedAt: string | null;
    createdAt: string;
  }[];
};

export type SponsorMetrics = {
  sponsors: SponsorStats;
  sponsorships: SponsorshipStats;
  sponsorshipGifts: { byCurrency: MoneyTotal[] };
};

export type SponsorPayment = {
  id: string;
  reference: string;
  amountMinor: number;
  currency: string;
  frequency: string;
  method: string;
  status: string;
  receiptNumber: number | null;
  confirmedAt: string | null;
  createdAt: string;
  sponsorshipId: string | null;
  childName: string | null;
  childCode: string | null;
};

export type SponsorLetter = {
  id: string;
  subject: string;
  body: string;
  status: string;
  locale: string;
  createdAt: string;
  deliveredAt: string | null;
  childName: string;
  childCode: string;
};

export type SponsorActivity = { id: string; kind: string; title: string; detail: string; createdAt: string };

export type SponsorDetail = {
  pages: { sponsorships: Paged<SponsorDetail["sponsorships"][number]>; children: Paged<SponsorDetail["children"][number]>; payments: Paged<SponsorDetail["payments"][number]>; letters: Paged<SponsorDetail["letters"][number]>; activity: Paged<SponsorDetail["activity"][number]> };
  sponsor: SponsorRow;
  summary: { activeChildren: number; monthlyPledges: MoneyTotal[]; totalPaid: MoneyTotal[]; outstanding: MoneyTotal[] };
  sponsorships: SponsorshipRow[];
  children: (SponsorshipRow["child"] & { amountMinor: number; currency: string; frequency: string; status: string })[];
  payments: SponsorPayment[];
  letters: SponsorLetter[];
  activity: SponsorActivity[];
};

export type DashboardSummary = {
  content: Record<string, { published: number; draft: number }>;
  newMessages: number | null;
  subscribers: number | null;
  sponsorship?: SponsorMetrics | null;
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
  rejectionReason: string | null;
  reviewedAt: string | null;
  /** Only in the list: the child this pays for, read fresh. */
  student?: { id: string; fullName: string; photoUrl: string | null } | null;
};

export type DeliveryStatus = "queued" | "sending" | "sent" | "failed" | "dead" | "skipped";

export type DonationDetail = DonationRow & {
  pages: { notifications: Paged<DonationDetail["notifications"][number]> };
  reviewedByName: string | null;
  subscriptionId?: string | null;
  /** Every status change, with who caused it (staff name when a person did it). */
  events: { id: string; status: string; source: string; note: string | null; createdAt: string; userName: string | null }[];
  /** The donor's receipt messages (original and resends). */
  notifications: { id: string; channel: string; status: DeliveryStatus; recipient: string; createdAt: string; sentAt: string | null; lastError: string | null; attempts: number }[];
  /** How the staff alert went: bell rows created and read, and email counts by status. */
  staffAlert: { inApp: { sent: number; read: number }; email: Record<string, number> };
  receiptToken: string;
  /** Link to the payment in the provider's dashboard (Stripe only). */
  providerUrl: string | null;
  /** A card gift that was confirmed and can be refunded through Stripe. */
  canRefund: boolean;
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
  pages: { distributions: Paged<GiftDetail["distributions"][number]>; events: Paged<GiftDetail["events"][number]> };
  events: { id: string; status: string; note: string | null; createdAt: string }[];
  distributions: { id: string; quantity: number; recipient: string; distributedOn: string; note: string | null }[];
  distributed: number;
  remaining: number;
};

export type ReportRow = { key: string | null; currency: string; total: string; count: string };

/** A row of a report table; which fields are filled depends on the view. Money is in USD cents. */
export type ReportTableRow = {
  key: string | null;
  /** Date and time of the latest record behind the row. */
  at: string | null;
  name?: string;
  status?: string;
  gifts?: number;
  total?: number;
  allocated?: number;
  goal?: number | string | null;
  ends?: string | null;
  currency?: string;
  received?: number;
  estimated?: number;
};

export type ReportTablePage = { rows: ReportTableRow[]; total: number; page: number; pageSize: number };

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
  donorCount: number;
  sponsors?: SponsorMetrics;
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
  updatedAt: string;
  funding: { received: number; donations: number; status: import("@cmp/shared/sponsorship").FundingStatus };
};

export type StudentList = {
  students: StudentRow[];
  stats: { total: number; needsSponsor: number; partial: number; funded: number; published: number; receivedUsd: number; monthlyUsd: number };
  generalFund: { currency: string; total: number; donations: number }[];
};

export type StudentDetail = StudentRow & {
  pages: { contributions: Paged<StudentDetail["contributions"][number]>; updates: Paged<StudentDetail["updates"][number]> };
  updates: { id: string; title: string; body: string; createdAt: string }[];
  /** Gifts for this child; `registeredSponsor` is true when the giver has a sponsor portal account (otherwise a guest). */
  contributions: (DonationRow & { registeredSponsor: boolean })[];
};

export type StudentLetter = { id: string; subject: string; status: "new" | "read" | "delivered"; sponsorName: string; createdAt: string; deliveredAt: string | null };

export type StudentActivity = { id: string; kind: "profile" | "document" | "fund" | "payment" | "letter"; summary: string; at: string; by: string | null };

export type StudentRecords = {
  pages: { progress: Paged<StudentRecords["progress"][number]>; documents: Paged<StudentRecords["documents"][number]> };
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
  pages: { items: Paged<SettlementDetail["items"][number]> };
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
