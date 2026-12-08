import { isRichText, paragraphs } from "@cmp/shared/localized";

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Editor HTML is cleaned by the API before it is saved; old plain text becomes escaped paragraphs. */
export function toBodyHtml(text: string): string {
  if (isRichText(text)) return text;
  return paragraphs(text).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
}
