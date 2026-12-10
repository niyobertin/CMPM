import { isLocale, type Locale } from "@cmp/shared/locales";
import { pick, type LocalizedText } from "@cmp/shared/localized";
import { config } from "../../config";
import type { Email } from "./mailer";
import { unsubscribeLink, type Recipient } from "./newsletter";
import { button, escape, layout } from "./templates";

/** Content types whose new entries are emailed to subscribers, and the page each one links to. */
export const announcedTypes = {
  events: (slug: string) => `/events/${slug}`,
  campaigns: (slug: string) => `/donate?purpose=campaign&campaign=${encodeURIComponent(slug)}`,
} as const;

export type AnnouncedType = keyof typeof announcedTypes;
export type Announcement = { type: AnnouncedType; slug: string; data: Record<string, unknown> };

type KindCopy = { subject: string; intro: string; cta: string };
type Copy = { events: KindCopy; campaigns: KindCopy; when: string; where: string; orOpen: string };

// TODO(i18n): fr/sw/rw wording awaits the ministry reviewer (listed in apps/web/src/i18n/review.md).
const copy: Record<Locale, Copy> = {
  en: {
    events: { subject: "New event: {title}", intro: "You are invited to a new event from Comfort My People International.", cta: "See the event details" },
    campaigns: { subject: "New campaign: {title}", intro: "We have launched a new campaign and would love your support.", cta: "Support this campaign" },
    when: "When",
    where: "Where",
    orOpen: "Or open this link:",
  },
  fr: {
    events: { subject: "Nouvel événement : {title}", intro: "Vous êtes invité(e) à un nouvel événement de Comfort My People International.", cta: "Voir les détails" },
    campaigns: { subject: "Nouvelle campagne : {title}", intro: "Nous lançons une nouvelle campagne et comptons sur votre soutien.", cta: "Soutenir cette campagne" },
    when: "Quand",
    where: "Où",
    orOpen: "Ou ouvrez ce lien :",
  },
  sw: {
    events: { subject: "Tukio jipya: {title}", intro: "Umealikwa kwenye tukio jipya la Comfort My People International.", cta: "Angalia maelezo ya tukio" },
    campaigns: { subject: "Kampeni mpya: {title}", intro: "Tumezindua kampeni mpya na tungependa msaada wako.", cta: "Saidia kampeni hii" },
    when: "Lini",
    where: "Wapi",
    orOpen: "Au fungua kiungo hiki:",
  },
  rw: {
    events: { subject: "Igikorwa gishya: {title}", intro: "Turagutumiye mu gikorwa gishya cya Comfort My People International.", cta: "Reba ibisobanuro by'igikorwa" },
    campaigns: { subject: "Ubukangurambaga bushya: {title}", intro: "Twatangije ubukangurambaga bushya kandi twifuza inkunga yanyu.", cta: "Shyigikira ubu bukangurambaga" },
    when: "Ryari",
    where: "Hehe",
    orOpen: "Cyangwa ufungure iyi link:",
  },
};

/** Past events and ended campaigns (an archive being filled in) are not worth an email. */
export function isCurrent(entry: Pick<Announcement, "type" | "data">, today = new Date().toISOString().slice(0, 10)): boolean {
  const date = entry.data[entry.type === "events" ? "startsAt" : "endsOn"];
  return typeof date !== "string" || !date || date.slice(0, 10) >= today;
}

/** The public page for the entry in one language, on the configured site address (SITE_URL). */
export function announcementLink(entry: Pick<Announcement, "type" | "slug">, locale: Locale): string {
  return `${config.siteUrl}/${locale}${announcedTypes[entry.type](entry.slug)}`;
}

function formatDay(iso: string, locale: Locale): string {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "rw" ? "rw-RW" : locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}

/** "When" and "Where" lines for events; nothing for campaigns. */
function eventFacts(entry: Announcement, locale: Locale, words: Copy): [string, string][] {
  if (entry.type !== "events") return [];
  const facts: [string, string][] = [];
  if (typeof entry.data.startsAt === "string") facts.push([words.when, formatDay(entry.data.startsAt, locale)]);
  const where = pick(entry.data.location as LocalizedText | undefined, locale);
  if (where) facts.push([words.where, where]);
  return facts;
}

/** Absolute image address: uploads are already absolute, built-in photos are served by the website. */
function imageUrl(data: Record<string, unknown>): string | null {
  const src = (data.image as { src?: unknown } | undefined)?.src;
  if (typeof src !== "string" || !src) return null;
  return /^https?:\/\//.test(src) ? src : `${config.siteUrl}${src.startsWith("/") ? "" : "/"}${src}`;
}

/** One subscriber's email about a newly published event or campaign, in their language. */
export function announcementEmail(entry: Announcement, subscriber: Recipient): Email {
  const locale: Locale = isLocale(subscriber.locale) ? subscriber.locale : "en";
  const words = copy[locale];
  const kind = words[entry.type];
  const title = pick(entry.data.title as LocalizedText | undefined, locale);
  const summary = pick(entry.data.summary as LocalizedText | undefined, locale);
  const link = announcementLink(entry, locale);
  const facts = eventFacts(entry, locale, words);
  const image = imageUrl(entry.data);
  const unsubscribe = unsubscribeLink(subscriber);

  const html = layout(
    [
      image ? `<img src="${escape(image)}" alt="" width="512" style="display:block;width:100%;height:auto;border-radius:12px;margin:0 0 16px">` : "",
      `<p style="margin:0 0 8px;color:#42526b">${escape(kind.intro)}</p>`,
      `<h2 style="font-size:22px;line-height:1.3;margin:0 0 12px;color:#0b2340">${escape(title)}</h2>`,
      `<p style="margin:0 0 14px">${escape(summary)}</p>`,
      ...facts.map(([label, value]) => `<p style="margin:0 0 4px"><strong>${escape(label)}:</strong> ${escape(value)}</p>`),
      button(link, kind.cta),
      `<p style="font-size:13px;color:#5b6b7f">${escape(words.orOpen)}<br><a href="${escape(link)}" style="color:#1f6b2b;word-break:break-all">${escape(link)}</a></p>`,
    ].join(""),
    `<a href="${unsubscribe.link}" style="color:#5b6b7f">${unsubscribe.label}</a>`,
  );
  const text = [kind.intro, "", title, "", summary, ...facts.map(([label, value]) => `${label}: ${value}`), "", `${kind.cta}: ${link}`, "", `${unsubscribe.label}: ${unsubscribe.link}`].join("\n");
  return { to: subscriber.email, subject: kind.subject.replace("{title}", title), html, text, headers: { "List-Unsubscribe": `<${unsubscribe.link}>` } };
}
