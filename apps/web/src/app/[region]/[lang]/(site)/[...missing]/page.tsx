import { notFound } from "next/navigation";

/** This route never renders a page, so there is nothing to validate for instant navigation. */
export const instant = false;

/** Any public URL no route matches (e.g. `/en/old-page`) gets the localized 404 page instead of Next's bare one. */
export default function MissingPage() {
  notFound();
}
