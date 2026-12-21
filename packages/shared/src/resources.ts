import { audienceOptions, focusOptions, type FieldDef } from "./fields";

export const contentTypes = ["news", "events", "programmes", "campaigns", "testimonials", "team", "gallery", "partners"] as const;
export type ContentType = (typeof contentTypes)[number];

export type ResourceDef = {
  type: ContentType;
  label: string;
  singular: string;
  description: string;
  /** Localized field shown in lists and used to suggest the slug. */
  titleField: string;
  /** Optional date field shown in lists and used for ordering. */
  dateField?: string;
  fields: FieldDef[];
  /** Public URL of one entry, when it has its own page. */
  publicPath?: (slug: string) => string;
};

const news: ResourceDef = {
  type: "news",
  label: "News & blog",
  singular: "article",
  description: "Stories and updates shown on the News page and the home page.",
  titleField: "title",
  publicPath: (slug) => `/news/${slug}`,
  fields: [
    { name: "title", label: "Title", kind: "localized", required: true },
    { name: "excerpt", label: "Short summary", kind: "localized", multiline: true, rows: 2, required: true },
    { name: "body", label: "Article", kind: "localized", multiline: true, rich: true, required: true },
    { name: "focus", label: "Focus area", kind: "select", options: focusOptions, required: true },
    { name: "image", label: "Cover image", kind: "image", required: true },
    { name: "featured", label: "Feature at the top of the News page", kind: "boolean" },
  ],
};

const events: ResourceDef = {
  type: "events",
  label: "Events",
  singular: "event",
  description: "Upcoming and past events. Events move to “Past” automatically after their date. Publishing a new upcoming event emails newsletter subscribers a link to it.",
  titleField: "title",
  dateField: "startsAt",
  publicPath: (slug) => `/events/${slug}`,
  fields: [
    { name: "title", label: "Title", kind: "localized", required: true },
    { name: "summary", label: "Short summary", kind: "localized", multiline: true, rows: 2, required: true },
    { name: "body", label: "Details", kind: "localized", multiline: true, rich: true, required: true },
    { name: "startsAt", label: "Date", kind: "date", required: true },
    { name: "time", label: "Time", kind: "timeRange", help: "The end time is optional." },
    { name: "location", label: "Location", kind: "localized", required: true },
    { name: "image", label: "Image", kind: "image", required: true },
    { name: "video", label: "Video", kind: "video", help: "Optional. Shown on the event page under the details." },
  ],
};

const programmes: ResourceDef = {
  type: "programmes",
  label: "Programmes & projects",
  singular: "programme",
  description: "The work shown on Our Work, Impact and Testimonials pages.",
  titleField: "title",
  publicPath: (slug) => `/programmes/${slug}`,
  fields: [
    { name: "title", label: "Title", kind: "localized", required: true },
    { name: "summary", label: "Short summary", kind: "localized", multiline: true, rows: 2, required: true },
    { name: "body", label: "Description", kind: "localized", multiline: true, rich: true, required: true },
    {
      name: "category",
      label: "Project category",
      kind: "select",
      options: [],
      optionsFrom: "projectCategories",
      required: true,
      help: "Decides which Projects menu entry lists it. Add or change categories under Project categories.",
    },
    {
      name: "audience",
      label: "Show to visitors in",
      kind: "select",
      options: audienceOptions,
      required: true,
      help: "Rwanda and International visitors see different project lists; choose Both to show it to everyone.",
    },
    { name: "focus", label: "Focus area", kind: "select", options: focusOptions, required: true },
    { name: "location", label: "Location", kind: "localized", required: true },
    {
      name: "status",
      label: "Project status",
      kind: "select",
      required: true,
      options: [
        { value: "ongoing", label: "Ongoing" },
        { value: "completed", label: "Completed" },
      ],
    },
    { name: "image", label: "Main image", kind: "image", required: true },
    { name: "gallery", label: "Photos from the field", kind: "images" },
  ],
};

const campaigns: ResourceDef = {
  type: "campaigns",
  label: "Campaigns",
  singular: "campaign",
  description: "Fundraising campaigns donors can choose on the Donate page. Progress appears in Reports. Publishing a new campaign emails newsletter subscribers a link to it.",
  titleField: "title",
  dateField: "endsOn",
  fields: [
    { name: "title", label: "Title", kind: "localized", required: true },
    { name: "summary", label: "Short summary", kind: "localized", multiline: true, rows: 2, required: true },
    { name: "goal", label: "Goal amount", kind: "number", help: "Optional. In the currency below." },
    {
      name: "currency",
      label: "Goal currency",
      kind: "select",
      required: true,
      options: [{ value: "USD", label: "USD" }],
    },
    { name: "startsOn", label: "Start date", kind: "date", help: "Optional. Before this date the campaign is listed as Upcoming and can't be given to yet." },
    { name: "endsOn", label: "End date", kind: "date", help: "After this date the campaign is no longer offered and moves to Completed." },
    { name: "emergency", label: "Emergency appeal", kind: "boolean", help: "Lists it under Emergency appeals in the Campaigns menu while it is open." },
    { name: "image", label: "Image", kind: "image" },
  ],
};

const testimonials: ResourceDef = {
  type: "testimonials",
  label: "Testimonials",
  singular: "testimonial",
  description: "Approved stories from the families the ministry serves. Publish only with their consent.",
  titleField: "name",
  publicPath: (slug) => `/testimonials/${slug}`,
  fields: [
    { name: "name", label: "Name", kind: "localized", required: true, help: "Usually the same in every language." },
    { name: "role", label: "Who they are", kind: "localized", required: true, help: "For example “Homeowner” or “Widow and mother”." },
    { name: "quote", label: "Short quote", kind: "localized", multiline: true, rows: 3, required: true },
    { name: "story", label: "Full story", kind: "localized", multiline: true, rows: 8, required: true },
    { name: "focus", label: "Focus area", kind: "select", options: focusOptions, required: true },
    { name: "image", label: "Photo", kind: "image", required: true },
  ],
};

const team: ResourceDef = {
  type: "team",
  label: "Team & leadership",
  singular: "team member",
  description: "Shown on the About page, in the order set here.",
  titleField: "name",
  fields: [
    { name: "name", label: "Name", kind: "localized", required: true },
    { name: "role", label: "Title", kind: "localized", required: true },
    { name: "email", label: "Email", kind: "email", help: "Optional. Shown on the About page so people can write to them." },
    { name: "phone", label: "Phone", kind: "phone", help: "Optional. Shown on the About page; tapping it calls on a phone." },
    { name: "photo", label: "Photo", kind: "image" },
  ],
};

const gallery: ResourceDef = {
  type: "gallery",
  label: "Gallery",
  singular: "photo",
  description: "Photos and videos on the Gallery page, filtered by focus area.",
  titleField: "caption",
  fields: [
    { name: "caption", label: "Caption (also the alt text)", kind: "localized", required: true },
    { name: "image", label: "Photo (also the video's thumbnail)", kind: "image", required: true },
    { name: "video", label: "Video", kind: "video", help: "Optional. Upload it in Media first (MP4 or WebM). The photo above is shown until someone presses play." },
    {
      name: "tag",
      label: "Category",
      kind: "select",
      required: true,
      options: [...focusOptions, { value: "community", label: "Community" }],
    },
  ],
};

const partners: ResourceDef = {
  type: "partners",
  label: "Partners",
  singular: "partner",
  description: "Organisations shown in the partners strip.",
  titleField: "name",
  fields: [
    { name: "name", label: "Name", kind: "localized", required: true },
    { name: "url", label: "Website", kind: "url", required: true },
    { name: "logo", label: "Logo", kind: "image" },
  ],
};

export const resources: Record<ContentType, ResourceDef> = {
  news,
  events,
  programmes,
  campaigns,
  testimonials,
  team,
  gallery,
  partners,
};

export function isContentType(value: string): value is ContentType {
  return (contentTypes as readonly string[]).includes(value);
}
