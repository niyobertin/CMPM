import { can } from "@cmp/shared/permissions";
import { isContentType, resources } from "@cmp/shared/resources";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import { Router } from "express";
import { ILike, IsNull } from "typeorm";
import { currentUser } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContactMessage, ContentEntry, User } from "../../entities";

export type SearchHit = { kind: "content" | "message" | "staff"; title: string; subtitle: string; href: string };

const LIMIT = 8;

async function searchContent(query: string): Promise<SearchHit[]> {
  const rows = await dataSource
    .getRepository(ContentEntry)
    .createQueryBuilder("e")
    .where("e.data::text ILIKE :pattern OR e.slug ILIKE :pattern", { pattern: `%${query}%` })
    .orderBy("e.updated_at", "DESC")
    .limit(LIMIT)
    .getMany();
  return rows.filter((row) => isContentType(row.type)).map((row) => {
    const resource = resources[row.type as keyof typeof resources];
    const title = primaryText(row.data[resource.titleField] as LocalizedText | undefined) || row.slug;
    return { kind: "content", title, subtitle: `${resource.label} · ${row.status}`, href: `/admin/content/${row.type}/${row.id}` };
  });
}

async function searchMessages(query: string): Promise<SearchHit[]> {
  const pattern = ILike(`%${query}%`);
  const rows = await dataSource.getRepository(ContactMessage).find({
    where: [{ name: pattern }, { email: pattern }, { message: pattern }],
    order: { createdAt: "DESC" },
    take: LIMIT,
  });
  return rows.map((row) => ({ kind: "message", title: row.name, subtitle: `${row.email} · ${row.subject}`, href: `/admin/messages?status=${row.status}` }));
}

async function searchStaff(query: string): Promise<SearchHit[]> {
  const pattern = ILike(`%${query}%`);
  const rows = await dataSource.getRepository(User).find({ where: [{ name: pattern, removedAt: IsNull() }, { email: pattern, removedAt: IsNull() }], take: LIMIT });
  return rows.map((row) => ({ kind: "staff", title: row.name, subtitle: `${row.email} · ${row.role}`, href: "/admin/users" }));
}

export const adminSearchRoutes = Router();

/** Searches what the signed-in user may see: content, contact messages and staff accounts. */
adminSearchRoutes.get("/search", async (request, response) => {
  const user = currentUser(request);
  const query = String(request.query.q ?? "").trim().slice(0, 80);
  if (query.length < 2) {
    response.json([]);
    return;
  }
  const groups = await Promise.all([
    can(user.role, "content:read") ? searchContent(query) : [],
    can(user.role, "inbox:read") ? searchMessages(query) : [],
    can(user.role, "users:manage") ? searchStaff(query) : [],
  ]);
  response.json(groups.flat());
});
