import type { Photo } from "../content-types";
import { L, type LocalizedPhoto } from "../localized";
import type { ContentType } from "../resources";
import { gallerySeed, partnersSeed, testimonialsSeed } from "./community";
import { eventsSeed } from "./events";
import { newsSeed } from "./news";
import { programmesSeed } from "./programmes";
import { teamSeed } from "./team";

export type SeedEntry = { slug: string; sortOrder: number; data: Record<string, unknown>; createdAt?: string; updatedAt?: string };

const photo = (image: Photo): LocalizedPhoto => ({ src: image.src, alt: L(image.alt) });
const joined = (body: string[]) => L(body.join("\n\n"));

const news = newsSeed.map((post, index) => ({
  slug: post.slug,
  sortOrder: index,
  createdAt: post.publishedAt,
  updatedAt: post.publishedAt,
  data: {
    title: L(post.title),
    excerpt: L(post.excerpt),
    body: joined(post.body),
    focus: post.focus,
    image: photo(post.image),
    featured: Boolean(post.featured),
  },
}));

const events = eventsSeed.map((event, index) => ({
  slug: event.slug,
  sortOrder: index,
  data: {
    title: L(event.title),
    summary: L(event.summary),
    body: joined(event.body),
    startsAt: event.startsAt,
    time: event.time,
    location: L(event.location),
    image: photo(event.image),
  },
}));

const programmes = programmesSeed.map((programme, index) => ({
  slug: programme.slug,
  sortOrder: index,
  data: {
    title: L(programme.title),
    summary: L(programme.summary),
    body: joined(programme.body),
    category: programme.category,
    audience: programme.audience,
    focus: programme.focus,
    location: L(programme.location),
    status: programme.status,
    image: photo(programme.image),
    gallery: programme.gallery.map(photo),
  },
}));

const testimonials = testimonialsSeed.map((story, index) => ({
  slug: story.slug,
  sortOrder: index,
  data: {
    name: L(story.name),
    role: L(story.role),
    quote: L(story.quote),
    story: L(story.story),
    focus: story.focus,
    image: photo(story.image),
  },
}));

const team = teamSeed.map((member, index) => ({
  slug: member.slug,
  sortOrder: index,
  data: { name: L(member.name), role: L(member.role), email: member.email ?? "", phone: member.phone ?? "", photo: member.photo ? photo(member.photo) : null },
}));

const gallery = gallerySeed.map((item, index) => ({
  slug: `photo-${index + 1}`,
  sortOrder: index,
  data: { caption: L(item.alt), image: photo(item), tag: item.tag },
}));

const partners = partnersSeed.map((partner, index) => ({
  slug: partner.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  sortOrder: index,
  data: {
    name: L(partner.name),
    url: partner.url,
    logo: partner.logo ? { src: partner.logo, alt: L(`${partner.name} logo`) } : null,
  },
}));

/** Built-in content: loaded into the database by the seed script and served when no database is configured. */
export const seedContent: Record<ContentType, SeedEntry[]> = {
  news,
  events,
  programmes,
  campaigns: [],
  testimonials,
  team,
  gallery,
  partners,
};
