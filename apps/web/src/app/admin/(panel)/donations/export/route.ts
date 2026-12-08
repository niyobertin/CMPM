import { adminApiResponse } from "@/auth/admin-api";
import { donationFilterKeys, filterQuery } from "@/cms/giving-store";

/** Streams the filtered donations CSV from the API (which checks permission and audits the export). */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const response = await adminApiResponse(`/donations.csv${filterQuery(params, donationFilterKeys)}`);
  return new Response(response.body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-donations.csv"', "Cache-Control": "no-store" },
  });
}
