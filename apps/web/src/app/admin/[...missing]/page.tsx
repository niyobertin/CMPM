import { notFound } from "next/navigation";

/** This route never renders a page, so there is nothing to validate for instant navigation. */
export const instant = false;

/** Any dashboard URL no route matches (e.g. `/admin/dashboard`) gets the dashboard 404 page instead of Next's bare one. */
export default function MissingAdminPage() {
  notFound();
}
