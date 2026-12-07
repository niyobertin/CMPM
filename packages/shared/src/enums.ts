/** Status and type values shared by the API (database columns) and the web app (forms, badges). */

export const roles = ["admin", "editor", "finance", "viewer"] as const;
export type Role = (typeof roles)[number];

export const entryStatuses = ["draft", "published"] as const;
export type EntryStatus = (typeof entryStatuses)[number];

export const messageStatuses = ["new", "read", "archived"] as const;
export type MessageStatus = (typeof messageStatuses)[number];

export const donorTypes = ["individual", "organization"] as const;
export type DonorType = (typeof donorTypes)[number];

export const paymentMethods = ["card", "mtn_momo", "airtel_money"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const donationStatuses = ["pending", "succeeded", "failed", "cancelled", "reversed"] as const;
export type DonationStatus = (typeof donationStatuses)[number];

export const frequencies = ["once", "monthly"] as const;
export type Frequency = (typeof frequencies)[number];

export const giftStatuses = ["offered", "approved", "received", "declined", "closed"] as const;
export type GiftStatus = (typeof giftStatuses)[number];
