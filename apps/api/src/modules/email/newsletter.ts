import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { NewsletterCampaign, NewsletterSubscriber } from "../../entities";
import { sendEmail } from "./mailer";
import { isRichText } from "@cmp/shared/localized";
import { cleanHtml } from "../../lib/rich-text";
import { layout } from "./templates";

function secret(): string {
  return process.env.DONATION_SECRET || "local-development-only";
}

/** Signed token so only the recipient can unsubscribe their own address. */
export function unsubscribeToken(email: string): string {
  return createHmac("sha256", secret()).update(`unsubscribe:${email}`).digest("base64url").slice(0, 24);
}

export function verifyUnsubscribe(email: string, token: string): boolean {
  const expected = Buffer.from(unsubscribeToken(email));
  const actual = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const unsubscribeLabels: Record<string, string> = { en: "Unsubscribe", fr: "Se désabonner", sw: "Jiondoe", rw: "Kwikura ku rutonde" };
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Editor HTML with inline styles: many mail apps drop <style> blocks, so each tag carries its own look. */
const emailStyles: Record<string, string> = {
  h2: "font-size:22px;line-height:1.3;margin:24px 0 8px;color:#0b2340",
  h3: "font-size:18px;line-height:1.35;margin:20px 0 6px;color:#0b2340",
  p: "margin:0 0 14px",
  ul: "margin:0 0 14px;padding-left:22px",
  ol: "margin:0 0 14px;padding-left:22px",
  li: "margin:0 0 4px",
  blockquote: "margin:0 0 14px;padding-left:12px;border-left:4px solid #f26b1d;color:#42526b;font-style:italic",
  a: "color:#1f6b2b;font-weight:bold",
};

function styledHtml(body: string): string {
  return cleanHtml(body).replace(/<(h2|h3|p|ul|ol|li|blockquote|a)(\s|>)/g, (_m, tag: string, after: string) => `<${tag} style="${emailStyles[tag]}"${after}`);
}

/** The plain-text copy of an editor newsletter: paragraphs, bullets and links kept readable. */
function htmlToText(body: string): string {
  return cleanHtml(body)
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g, "$2 ($1)")
    .replace(/<li[^>]*>/g, "• ")
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|h2|h3|li|blockquote)>/g, "\n")
    .replace(/<\/(ul|ol)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Plain text with blank lines between paragraphs → simple HTML paragraphs (links made clickable). */
function toHtml(body: string): string {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escape(paragraph.trim()).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#1f6b2b">$1</a>')}</p>`)
    .join("");
}

export type Recipient = Pick<NewsletterSubscriber, "email" | "locale">;

/** The signed one-click unsubscribe link and its label in the subscriber's language. */
export function unsubscribeLink(subscriber: Recipient): { link: string; label: string } {
  const link = `${config.siteUrl}/${subscriber.locale}/newsletter/unsubscribe?e=${encodeURIComponent(subscriber.email)}&t=${unsubscribeToken(subscriber.email)}`;
  return { link, label: unsubscribeLabels[subscriber.locale] ?? unsubscribeLabels.en };
}

export function newsletterEmail(campaign: Pick<NewsletterCampaign, "subject" | "body">, subscriber: Recipient) {
  const { link, label } = unsubscribeLink(subscriber);
  const rich = isRichText(campaign.body);
  return {
    to: subscriber.email,
    subject: campaign.subject,
    html: layout(rich ? styledHtml(campaign.body) : toHtml(campaign.body), `<a href="${link}" style="color:#5b6b7f">${label}</a>`),
    text: `${rich ? htmlToText(campaign.body) : campaign.body}\n\n${label}: ${link}`,
    headers: { "List-Unsubscribe": `<${link}>` },
  };
}

/** Recipients: active subscribers, optionally only one language. */
export function audience(locale: string): Promise<NewsletterSubscriber[]> {
  return dataSource.getRepository(NewsletterSubscriber).find({ where: { active: true, ...(locale === "all" ? {} : { locale }) } });
}

/** Sends one email per subscriber in the background and records delivered / failed counts. */
export async function sendCampaign(campaignId: string): Promise<void> {
  const repository = dataSource.getRepository(NewsletterCampaign);
  const campaign = await repository.findOneByOrFail({ id: campaignId });
  let delivered = 0;
  let failed = 0;
  for (const subscriber of await audience(campaign.locale)) {
    const result = await sendEmail(newsletterEmail(campaign, subscriber));
    if (result.ok) delivered += 1;
    else failed += 1;
  }
  await repository.update(campaignId, { status: "sent", delivered, failed, sentAt: new Date() });
}
