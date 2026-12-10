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
