import { adminApiResponse } from "@/auth/admin-api";

/** Streams the in-kind gifts CSV from the API (permission-checked and audited there). */
export async function GET() {
  const response = await adminApiResponse("/gifts.csv");
  return new Response(response.body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-in-kind-gifts.csv"', "Cache-Control": "no-store" },
  });
}
