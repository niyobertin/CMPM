/** Lower-case words of a search box entry (at least 2 letters, at most 6 words). */
export function searchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 2)
    .slice(0, 6);
}

/** True when every search word appears somewhere in the text (accents and case ignored). */
export function matchesAll(text: string, terms: string[]): boolean {
  if (terms.length === 0) return false;
  const haystack = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return terms.every((term) => haystack.includes(term));
}
