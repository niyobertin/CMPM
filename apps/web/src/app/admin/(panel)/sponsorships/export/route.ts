import { adminApiResponse } from "@/auth/admin-api";
import { filterQuery } from "@/cms/giving-store";

const exportKeys = ["q", "status", "paymentStatus", "frequency", "currency", "sort"];

/** Streams the filtered sponsorships CSV from the API (permission checked and export audited there). */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const response = await adminApiResponse(`/sponsorships.csv${filterQuery(params, exportKeys)}`);
  return new Response(response.body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-sponsorships.csv"', "Cache-Control": "no-store" },
  });
}
