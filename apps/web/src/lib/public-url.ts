import { siteConfig } from "@/config/site";

/**
 * A URL on the public website for redirects from route handlers. `request.url` is the address the server
 * itself listens on (often http://localhost:3000 behind a proxy), so it must not be used to send visitors on.
 */
export function publicUrl(path: string): URL {
  return new URL(path, siteConfig.url);
}
