/**
 * Preview, development and staging copies must stay out of search results. Vercel says which it is;
 * set SITE_NOINDEX=1 on any other staging server.
 */
export const siteIsIndexable = !process.env.SITE_NOINDEX && !["preview", "development"].includes(process.env.VERCEL_ENV ?? "");
