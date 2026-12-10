import type { FieldDef } from "./fields";
import { impactFigures, servingSince } from "./seed/community";

export type ImpactSettings = { students: number | null; families: number | null; projects: number | null; servingSince: number };
export type ContactSettings = { email: string; phone: string; usOffice: string; rwandaOffice: string; mapUrl: string };
export type SocialSettings = { facebook: string; youtube: string; instagram: string; x: string };

export type SettingsMap = {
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
    youtube: "",
    instagram: "https://www.instagram.com/comfortmypeoplerwanda/",
    x: "https://twitter.com/CMP_Ministry",
  },
};


export const settingsGroups = { impact, contact, social } as const;
export const settingsKeys = Object.keys(settingsGroups) as SettingsKey[];

export function isSettingsKey(value: string): value is SettingsKey {
  return value in settingsGroups;
}
