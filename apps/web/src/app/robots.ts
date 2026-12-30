import type { MetadataRoute } from "next";
import { siteIsIndexable } from "@/config/indexing";
import { siteConfig } from "@/config/site";

/** Personal and staff areas. They are protected by sign-in or signed links; this only keeps crawlers away. */
const privatePaths = ["/admin", "/api", "/*/sponsor/my", "/*/donate/receipt", "/*/donate/thank-you", "/*/newsletter"];

export default function robots(): MetadataRoute.Robots {
  if (!siteIsIndexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: privatePaths },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
