import { adminApiResponse } from "@/auth/admin-api";

/** Streams the children CSV from the API (which checks permission and audits the export). */
export async function GET() {
  const response = await adminApiResponse("/students.csv");
  return new Response(response.body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-children.csv"', "Cache-Control": "no-store" },
  });
}
