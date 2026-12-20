import { adminApiResponse } from "@/auth/admin-api";
import { filterQuery } from "@/cms/giving-store";
import { sponsorFilterKeys } from "@/cms/sponsors-store";

/** Streams the filtered sponsors CSV from the API (permission checked and export audited there). */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const response = await adminApiResponse(`/sponsors.csv${filterQuery(params, sponsorFilterKeys)}`);
  return new Response(response.body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-sponsors.csv"', "Cache-Control": "no-store" },
  });
}
