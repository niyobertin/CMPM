import { cacheLife } from "next/cache";
import { getPublishedEntries, getSettings } from "@/cms/store";
import { pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { getLocale } from "@/i18n/dictionaries";
import { toPhoto } from "./photo";
import type { FocusArea, GalleryPhoto, GalleryTag, ImpactStat, Partner, Testimonial } from "./types";

type TestimonialData = {
  name: LocalizedText;
  role: LocalizedText;
  quote: LocalizedText;
  story: LocalizedText;
  focus: FocusArea;
  image: LocalizedPhoto;
};
type GalleryData = { caption: LocalizedText; image: LocalizedPhoto; video?: string; tag: GalleryTag };
type PartnerData = { name: LocalizedText; url: string; logo: LocalizedPhoto | null };

export async function getTestimonials(): Promise<Testimonial[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<TestimonialData>("testimonials"), getLocale()]);
  return entries.map(({ slug, data }) => ({
    slug,
    name: pick(data.name, locale),
    role: pick(data.role, locale),
    quote: pick(data.quote, locale),
    story: pick(data.story, locale),
    image: toPhoto(data.image, locale),
    focus: data.focus,
  }));
}

export async function getTestimonial(slug: string): Promise<Testimonial | undefined> {
  return (await getTestimonials()).find((testimonial) => testimonial.slug === slug);
}

export async function getTestimonialSlugs(): Promise<string[]> {
  return (await getTestimonials()).map((testimonial) => testimonial.slug);
}

export async function getPartners(): Promise<Partner[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<PartnerData>("partners"), getLocale()]);
  return entries.map(({ data }) => ({ name: pick(data.name, locale), url: data.url, logo: data.logo?.src || undefined }));
}

export async function getGalleryPhotos(): Promise<GalleryPhoto[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<GalleryData>("gallery"), getLocale()]);
  return entries.map(({ data }) => ({ src: data.image.src, alt: pick(data.caption, locale), tag: data.tag, ...(data.video ? { video: data.video } : {}) }));
}

/** Figures come from admin Settings; "years of service" is recomputed daily. */
export async function getImpactStats(): Promise<ImpactStat[]> {
  const impact = await getSettings("impact");
  const years = (await currentYear()) - impact.servingSince;
  return [
    { key: "students", value: impact.students, suffix: "+" },
    { key: "families", value: impact.families, suffix: "+" },
    { key: "projects", value: impact.projects, suffix: "+" },
    { key: "years", value: years },
  ];
}

async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
