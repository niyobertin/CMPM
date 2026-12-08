import { adminApiResponse } from "@/auth/admin-api";

/** Streams a private document from the API (which checks permission and audits the download). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; documentId: string }> }) {
  const { id, documentId } = await params;
  const response = await adminApiResponse(`/students/${id}/documents/${documentId}`);
  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "no-store",
    },
  });
}
