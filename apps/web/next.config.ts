import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/** Personal and staff addresses: never listed in search results, whatever the page itself says. */
const privateSources = ["/admin/:path*", "/api/:path*", "/:lang/sponsor/my/:path*", "/:lang/donate/receipt/:path*", "/:lang/donate/thank-you/:path*", "/:lang/newsletter/:path*"];

/** The public address as configured at build time, e.g. "comfortmypeople.org". */
const siteHost = process.env.SITE_URL ? new URL(process.env.SITE_URL).host : "";

/** Copies of the site that must not compete with the real address in search results. */
function duplicateHostHeaders() {
  const isStaging = Boolean(process.env.SITE_NOINDEX) || process.env.VERCEL_ENV === "preview";
  if (isStaging) return [{ source: "/:path*", headers: noindex }];
  // With a real domain configured, the same site on its *.vercel.app address is a duplicate.
  if (!siteHost || siteHost.endsWith(".vercel.app")) return [];
  return [{ source: "/:path*", has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }], headers: noindex }];
}

const nextConfig: NextConfig = {
  transpilePackages: ["@cmp/shared"],
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    // Uploads from the dashboard live on Cloudinary; in development without Cloudinary the API serves them.
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      // Photos carried over from comfortmypeople.org.
      { protocol: "https", hostname: "images.squarespace-cdn.com" },
      ...(isDev ? [{ protocol: "http" as const, hostname: "localhost", port: "4000" }] : []),
    ],
    // Only needed for the local API in development.
    dangerouslyAllowLocalIP: isDev,
  },
  async redirects() {
    // "www." and the bare domain are one site: send visitors to the configured one.
    if (!siteHost || siteHost.startsWith("www.") || siteHost.startsWith("localhost")) return [];
    return [{ source: "/:path*", has: [{ type: "host", value: `www.${siteHost}` }], destination: `https://${siteHost}/:path*`, permanent: true }];
  },
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      // Browsers ignore this over plain http; over https they stop trying http afterwards.
      ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]),
    ];
    return [
      { source: "/:path*", headers: common },
      ...privateSources.map((source) => ({ source, headers: noindex })),
      ...duplicateHostHeaders(),
      // The dashboard must never be embedded in another site (clickjacking).
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
