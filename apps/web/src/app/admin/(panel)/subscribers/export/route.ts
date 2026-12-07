import { audit } from "@/auth/audit";
import { can } from "@/auth/permissions";
import { getSessionUser } from "@/auth/session";
import { listSubscribers } from "@/cms/inbox-store";

/** Quotes a CSV cell and neutralises spreadsheet formulas. */
function cell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !can(user.role, "inbox:read")) return new Response("Forbidden", { status: 403 });

  const subscribers = (await listSubscribers()).filter((s) => s.active);
  const rows = [["email", "language", "joined"], ...subscribers.map((s) => [s.email, s.locale, s.createdAt.toISOString()])];
  await audit({ userId: user.id, action: "export", entity: "subscriber", summary: `Exported ${subscribers.length} newsletter subscribers` });

  return new Response(rows.map((row) => row.map(cell).join(",")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cmp-newsletter-subscribers.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
