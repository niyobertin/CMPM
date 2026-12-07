export type FocusArea = "shelter" | "water" | "light" | "learning";

export type Photo = { src: string; alt: string };

export type Programme = {
  slug: string;
  focus: FocusArea;
  title: string;
  summary: string;
  body: string[];
  image: Photo;
  gallery: Photo[];
  location: string;
  status: "ongoing" | "completed";
};

export type NewsPost = {
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  /** ISO date, e.g. "2026-11-20". */
  publishedAt: string;
  image: Photo;
  focus: FocusArea;
  featured?: boolean;
};

export type EventItem = {
  slug: string;
  title: string;
  summary: string;
  body: string[];
  startsAt: string;
  time: string;
  location: string;
  image: Photo;
  /** TODO(api): computed by the API from the date; stored here to keep pages static. */
  isUpcoming: boolean;
};

export type Testimonial = {
  slug: string;
  name: string;
  role: string;
  quote: string;
  story: string;
  image: Photo;
  focus: FocusArea;
};

export type GalleryTag = FocusArea | "community";

export type GalleryPhoto = Photo & { tag: GalleryTag };

export type TeamMember = {
  slug: string;
  name: string;
  role: string;
  bio: string;
  /** Omit until the ministry sends a photo; the card shows initials instead. */
  photo?: Photo;
};

export type Partner ={ name: string; url: string; logo?: string };

/** `value: null` = figure not yet provided by the ministry; shown as "[#]". */
export type ImpactStat = { key: "students" | "families" | "projects" | "years"; value: number | null; suffix?: string };
