import sanitizeHtml from "sanitize-html";
import type { FieldDef } from "@cmp/shared/fields";
import type { LocalizedText } from "@cmp/shared/localized";

/** The formatting the editor can produce; everything else (scripts, styles, events) is removed. */
const options: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "h2", "h3", "strong", "em", "u", "s", "a", "ul", "ol", "li", "blockquote", "hr", "code"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  exclusiveFilter: (frame) => frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren?.length,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }) },
};

export function cleanHtml(html: string): string {
  return sanitizeHtml(html, options).trim();
}

/** An empty editor still sends "<p></p>": treat it as no text. */
function cleanText(value: string): string {
  const html = cleanHtml(value);
  return sanitizeHtml(html, { allowedTags: [] }).trim() ? html : "";
}

/** Cleans every rich text field of an entry, in every language. */
export function cleanRichFields(fields: FieldDef[], data: Record<string, unknown>): Record<string, unknown> {
  const out = { ...data };
  for (const field of fields) {
    if (field.kind !== "localized" || !field.rich) continue;
    const text = out[field.name] as LocalizedText | undefined;
    if (!text) continue;
    out[field.name] = Object.fromEntries(Object.entries(text).map(([locale, value]) => [locale, cleanText(value ?? "")]));
  }
  return out;
}
