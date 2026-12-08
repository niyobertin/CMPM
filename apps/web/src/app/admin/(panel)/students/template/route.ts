import { adminApiResponse } from "@/auth/admin-api";

export async function GET() {
  const response = await adminApiResponse("/students/template.xlsx");
  return new Response(response.body, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="cmp-students-template.xlsx"',
    },
  });
}
