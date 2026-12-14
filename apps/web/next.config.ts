import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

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
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    return [
      { source: "/:path*", headers: common },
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
