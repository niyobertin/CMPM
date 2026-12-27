import type { FieldDef } from "./fields";
import { impactFigures, servingSince } from "./seed/community";

export type ImpactSettings = { students: number | null; families: number | null; projects: number | null; servingSince: number };
export type ContactSettings = { email: string; phone: string; usOffice: string; rwandaOffice: string; mapUrl: string };
export type SocialSettings = { facebook: string; youtube: string; instagram: string; x: string };

export type SponsorshipSettings = { pastDueAfterDays: number; autoReminders: boolean };

export type SettingsMap = {
  sponsorship: SponsorshipSettings;
  impact: ImpactSettings;
  contact: ContactSettings;
  social: SocialSettings;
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
  // From comfortmypeople.org; the ministry can update these in Settings.
  defaults: {
    email: "tisha.boney2017@gmail.com",
    phone: "(918) 864-2924",
    usOffice: "1041 2nd St, Mid America Industrial Park, Pryor, OK 74361, USA",
    rwandaOffice: "",
    mapUrl: "",
  },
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
  // From comfortmypeople.org; the ministry can update these in Settings.
  defaults: {
    facebook: "https://www.facebook.com/Comfort-My-People-238205029549505",
    youtube: "https://www.youtube.com/@ComfortMyPeople_International",
    instagram: "https://www.instagram.com/comfortmypeoplerwanda/",
    x: "https://twitter.com/CMP_Ministry",
  },
};


const sponsorship: SettingsGroup<"sponsorship"> = {
  key: "sponsorship",
  label: "Sponsorship payments",
  description: "When a late monthly payment counts as past due, and whether sponsors are reminded automatically.",
  fields: [
    { name: "pastDueAfterDays", label: "Past due after (days late)", kind: "number", required: true, help: "Until then a late payment shows as Overdue." },
    { name: "autoReminders", label: "Email a reminder automatically", kind: "boolean", help: "One email for each missed payment, sent once it is past due." },
  ],
  defaults: { pastDueAfterDays: 90, autoReminders: false },
};

export const settingsGroups = { impact, contact, social, sponsorship } as const;
export const settingsKeys = Object.keys(settingsGroups) as SettingsKey[];

export function isSettingsKey(value: string): value is SettingsKey {
  return value in settingsGroups;
}
