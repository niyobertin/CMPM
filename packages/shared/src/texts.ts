import { z } from "zod";

/** Fixed website texts editors may change. `key` is the dictionary path (e.g. "home.heroTitle"). */
export type EditableText = { key: string; label: string; multiline?: boolean };
/** `path` is the page these texts appear on (without the language), when it is a single page. */
export type TextGroup = { id: string; label: string; path?: string; texts: EditableText[] };

export const textGroups: TextGroup[] = [
  {
    id: "home",
    label: "Home page",
    path: "/",
    texts: [
      { key: "home.heroTitle", label: "Hero: title" },
      { key: "home.heroText", label: "Hero: text", multiline: true },
      { key: "home.statsTitle", label: "Impact numbers: heading" },
      { key: "home.visionTitle", label: "Vision: title" },
      { key: "home.visionText", label: "Vision: text", multiline: true },
      { key: "home.testimonialsIntro", label: "Testimonials: intro" },
    ],
  },
  {
    id: "about",
    label: "About page",
    path: "/about",
    texts: [
      { key: "pages.about.intro", label: "Intro", multiline: true },
      { key: "pages.about.missionTitle", label: "Mission: heading" },
      { key: "pages.about.missionText", label: "Mission: text", multiline: true },
      { key: "pages.about.visionTitle", label: "Vision: heading" },
      { key: "pages.about.visionText", label: "Vision: text", multiline: true },
      { key: "pages.about.purposeTitle", label: "Purpose: heading" },
      { key: "pages.about.purposeText", label: "Purpose: text", multiline: true },
      { key: "pages.about.teamIntro", label: "Team: intro", multiline: true },
    ],
  },
  {
    id: "giving",
    label: "Donate & sponsor",
    path: "/donate",
    texts: [
      { key: "pages.donate.title", label: "Donate: title" },
      { key: "pages.donate.intro", label: "Donate: intro", multiline: true },
      { key: "pages.sponsor.intro", label: "Sponsor: intro", multiline: true },
      { key: "cta.title", label: "Call to action band: title" },
      { key: "cta.text", label: "Call to action band: text", multiline: true },
    ],
  },
  {
    id: "other",
    label: "Other pages & footer",
    texts: [
      { key: "pages.work.intro", label: "Our work: intro", multiline: true },
      { key: "pages.impact.intro", label: "Impact: intro", multiline: true },
      { key: "pages.events.intro", label: "Events: intro", multiline: true },
      { key: "pages.news.intro", label: "News: intro", multiline: true },
      { key: "pages.contact.intro", label: "Contact: intro", multiline: true },
      { key: "footer.mission", label: "Footer: mission line", multiline: true },
    ],
  },
];

export const editableKeys = new Set(textGroups.flatMap((group) => group.texts.map((text) => text.key)));

const localized = z.object({ en: z.string().trim().max(2000).optional(), fr: z.string().trim().max(2000).optional(), sw: z.string().trim().max(2000).optional(), rw: z.string().trim().max(2000).optional() });

/** Overrides keyed by dictionary path; only known keys are accepted. Empty values fall back to the built-in text. */
export const textOverridesSchema = z.record(z.string(), localized).refine((value) => Object.keys(value).every((key) => editableKeys.has(key)), "Unknown text key.");

export type TextOverrides = z.infer<typeof textOverridesSchema>;
