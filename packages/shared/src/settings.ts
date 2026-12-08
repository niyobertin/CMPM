import type { FieldDef } from "./fields";
import { impactFigures, servingSince } from "./seed/community";

export type ImpactSettings = { students: number | null; families: number | null; projects: number | null; servingSince: number };
export type ContactSettings = { email: string; phone: string; usOffice: string; rwandaOffice: string; mapUrl: string };
export type SocialSettings = { facebook: string; youtube: string; instagram: string; x: string };
export type GivingSettings = { cardDonationUrl: string };

export type SettingsMap = {
  impact: ImpactSettings;
  contact: ContactSettings;
  social: SocialSettings;
  giving: GivingSettings;
};
export type SettingsKey = keyof SettingsMap;

type SettingsGroup<K extends SettingsKey> = {
  key: K;
  label: string;
  description: string;
  fields: FieldDef[];
  defaults: SettingsMap[K];
};

const impact: SettingsGroup<"impact"> = {
  key: "impact",
  label: "Impact figures",
  description: "The counters on the home page. Leave a figure empty to show “[#]” until it is confirmed.",
  fields: [
    { name: "students", label: "Students sponsored", kind: "number" },
    { name: "families", label: "Families supported", kind: "number" },
    { name: "projects", label: "Projects completed", kind: "number" },
    { name: "servingSince", label: "Serving since (year)", kind: "number", required: true, help: "“Years of service” is counted from this year." },
  ],
  defaults: { ...impactFigures, servingSince },
};

const contact: SettingsGroup<"contact"> = {
  key: "contact",
  label: "Contact details",
  description: "Shown in the footer and on the Contact page. Empty values are hidden.",
  fields: [
    { name: "email", label: "Public email", kind: "text" },
    { name: "phone", label: "Public phone", kind: "text" },
    { name: "usOffice", label: "US office address", kind: "text" },
    { name: "rwandaOffice", label: "Rwanda office address", kind: "text" },
    { name: "mapUrl", label: "Google Maps link", kind: "url", help: "Share link of the ministry's Google Business Profile." },
  ],
  // TODO(client): confirm the Rwanda office address, phone and public email.
  defaults: { email: "", phone: "", usOffice: "1255 Hidalgo Dr, Laramie, WY 82072, USA", rwandaOffice: "", mapUrl: "" },
};

const social: SettingsGroup<"social"> = {
  key: "social",
  label: "Social media",
  description: "Links in the footer. Empty values are hidden.",
  fields: [
    { name: "facebook", label: "Facebook page", kind: "url" },
    { name: "youtube", label: "YouTube channel", kind: "url" },
    { name: "instagram", label: "Instagram", kind: "url" },
    { name: "x", label: "X (Twitter)", kind: "url" },
  ],
  // TODO(client): add the Ministry's social page URLs.
  defaults: { facebook: "", youtube: "", instagram: "", x: "" },
};

const giving: SettingsGroup<"giving"> = {
  key: "giving",
  label: "Giving",
  description: "Where the “Give by card” button sends donors (the existing authorised card gateway).",
  fields: [{ name: "cardDonationUrl", label: "Card / PayPal donation link", kind: "url", required: true }],
  /** Existing card gateway, kept unchanged per contract. */
  defaults: { cardDonationUrl: "https://www.paypal.com/us/fundraiser/charity/3526118" },
};

export const settingsGroups = { impact, contact, social, giving } as const;
export const settingsKeys = Object.keys(settingsGroups) as SettingsKey[];

export function isSettingsKey(value: string): value is SettingsKey {
  return value in settingsGroups;
}
