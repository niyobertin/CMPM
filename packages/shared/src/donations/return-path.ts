/**
 * The page a donor started from, so they can go back to it after paying. Only a plain path on our own
 * website is accepted (never an address with a host), so it cannot be used to send people elsewhere.
 */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim();
  if (path.length === 0 || path.length > 300) return null;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(path) || /^\/[a-z]+:/i.test(path)) return null;
  const route = path.split(/[?#]/)[0];
  // Not the payment pages themselves (that would loop), the dashboard or the API.
  if (/(^|\/)(donate\/(thank-you|receipt)|admin|api)(\/|$)/.test(route)) return null;
  return path;
}

/** The path of a page address (e.g. a Referer header), only when it belongs to `host`. */
export function returnPathFromUrl(url: string | null | undefined, host: string | null | undefined): string | null {
  if (!url || !host) return null;
  try {
    const parsed = new URL(url);
    return parsed.host === host ? safeReturnPath(`${parsed.pathname}${parsed.search}`) : null;
  } catch {
    return null;
  }
}
