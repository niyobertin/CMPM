import type { Metadata } from "next";

/** Title + description + Open Graph for a page, in one call. */
export function pageMetadata(title: string, description: string, image?: string): Metadata {
  return {
    title,
    description,
    openGraph: { title, description, images: image ? [image] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}
