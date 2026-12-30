import type { Metadata } from "next";

/**
 * Ownership tags for Google Search Console and Bing Webmaster Tools. The values come from the environment
 * (GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION) and are read when the site is built. See docs/seo.md.
 */
export function searchVerification(): Metadata["verification"] {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();
  return { google: google || undefined, other: bing ? { "msvalidate.01": bing } : {} };
}
