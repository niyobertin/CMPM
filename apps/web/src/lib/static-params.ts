/**
 * Params for pages built per item (news, events, programmes).
 * With Cache Components, generateStaticParams must return at least one entry, but a new
 * site may have no items yet: then a placeholder slug is built, which renders "not found".
 * Items added later are rendered on their first visit.
 */
export const PLACEHOLDER_SLUG = "_";

export function slugParams(slugs: string[]): { slug: string }[] {
  return (slugs.length ? slugs : [PLACEHOLDER_SLUG]).map((slug) => ({ slug }));
}
