export type FocusArea = "shelter" | "water" | "light" | "learning";

export type Photo = { src: string; alt: string };

export type Programme = {
  slug: string;
  /** Slug of a project category (managed in the dashboard). */
  category: string;
  /** Which visitors see it: Rwanda, International or both. */
  audience: "both" | "rwanda" | "international";
  focus: FocusArea;
  title: string;
  summary: string;
  /** Description as safe HTML (formatted text from the editor, or old plain text turned into paragraphs). */
  bodyHtml: string;
  image: Photo;
  gallery: Photo[];
  location: string;
  status: "ongoing" | "completed";
};

export type NewsPost = {
  slug: string;
  title: string;
  excerpt: string;
  /** Article as safe HTML (formatted text from the editor, or old plain text turned into paragraphs). */
  bodyHtml: string;
  /** ISO timestamps: when the article was written and last changed. */
  createdAt: string;
  updatedAt: string;
  image: Photo;
  focus: FocusArea;
  featured?: boolean;
};

export type EventItem = {
  slug: string;
  title: string;
  summary: string;
  /** Details as safe HTML (formatted text from the editor, or old plain text turned into paragraphs). */
  bodyHtml: string;
  startsAt: string;
  time: string;
  location: string;
  image: Photo;
  /** TODO(api): computed by the API from the date; stored here to keep pages static. */
  isUpcoming: boolean;
  /** Optional video: an uploaded mp4/webm file or a YouTube/Vimeo link. */
  video?: string;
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

export type GalleryPhoto = Photo & { tag: GalleryTag; /** Address of a video to play instead of showing the photo only. */ video?: string };

export type TeamMember = {
  slug: string;
  name: string;
  role: string;
  /** Public contact details, when the person agreed to share them. */
  email?: string;
  phone?: string;
  /** Omit until the ministry sends a photo; the card shows initials instead. */
  photo?: Photo;
};

export type Partner ={ name: string; url: string; logo?: string };

/** `value: null` = figure not yet provided by the ministry; shown as "[#]". */
export type ImpactStat = { key: "students" | "families" | "projects" | "years"; value: number | null; suffix?: string };
