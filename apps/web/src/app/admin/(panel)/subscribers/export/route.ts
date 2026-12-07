import { adminApiResponse } from "@/auth/admin-api";

/** Streams the CSV export from the API (which checks permission and audits the export). */
export async function GET() {
  const response = await adminApiResponse("/subscribers.csv");
  return new Response(response.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cmp-newsletter-subscribers.csv"',
      "Cache-Control": "no-store",
    },
  });
}
