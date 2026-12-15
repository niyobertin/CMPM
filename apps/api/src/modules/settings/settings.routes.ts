import { isSettingsKey, settingsGroups, settingsKeys, type SettingsMap } from "@cmp/shared/settings";
import { textOverridesSchema, type TextOverrides } from "@cmp/shared/texts";
import { dataSchema } from "@cmp/shared/validation";
import { Router } from "express";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donation, Setting } from "../../entities";
import { notFound, param, parse } from "../../lib/http";

/** Every settings group merged over its defaults, so new fields always have a value. */
export async function readSettings(): Promise<SettingsMap> {
  const rows = await dataSource.getRepository(Setting).find();
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const merged = Object.fromEntries(settingsKeys.map((key) => [key, { ...settingsGroups[key].defaults, ...stored[key] }])) as SettingsMap;
  return { ...merged, impact: { ...merged.impact, students: await sponsoredChildren() } };
}

/** Real count: children who have received at least one successful gift. */
async function sponsoredChildren(): Promise<number> {
  const row = await dataSource
    .getRepository(Donation)
    .createQueryBuilder("d")
    .select("COUNT(DISTINCT d.student_id)", "count")
    .where("d.status = :status AND d.student_id IS NOT NULL", { status: "succeeded" })
    .getRawOne<{ count: string }>();
  return Number(row?.count ?? 0);
}

export const publicSettingsRoutes = Router();

publicSettingsRoutes.get("/settings", async (_request, response) => {
  response.json(await readSettings());
});

export const adminSettingsRoutes = Router();

adminSettingsRoutes.put("/settings/:key", requirePermission("settings:write"), async (request, response) => {
  const key = param(request, "key");
  if (!isSettingsKey(key)) throw notFound("Unknown settings group");
  const user = currentUser(request);
  const value = parse(dataSchema(settingsGroups[key].fields), request.body) as Record<string, unknown>;
  await dataSource.getRepository(Setting).save({ key, value, updatedBy: user.id });
  await audit({ userId: user.id, action: "update", entity: "settings", entityId: key, summary: `Updated ${settingsGroups[key].label.toLowerCase()}` });
  response.status(204).end();
});

// ---------- Editable page texts (CMPM-14) ----------

const TEXTS_KEY = "texts";

async function readTexts(): Promise<TextOverrides> {
  const row = await dataSource.getRepository(Setting).findOneBy({ key: TEXTS_KEY });
  return (row?.value ?? {}) as TextOverrides;
}

publicSettingsRoutes.get("/texts", async (_request, response) => {
  response.json(await readTexts());
});

/** Saves overrides for some keys; empty languages are dropped so the built-in translation shows. */
adminSettingsRoutes.put("/texts", requirePermission("content:write"), async (request, response) => {
  const user = currentUser(request);
  const incoming = parse(textOverridesSchema, request.body);
  const merged = { ...(await readTexts()) } as Record<string, Record<string, string | undefined>>;
  for (const [key, values] of Object.entries(incoming)) {
    const kept = Object.fromEntries(Object.entries(values).filter(([, text]) => text));
    if (Object.keys(kept).length) merged[key] = kept;
    else delete merged[key];
  }
  await dataSource.getRepository(Setting).save({ key: TEXTS_KEY, value: merged, updatedBy: user.id });
  await audit({ userId: user.id, action: "update", entity: "texts", summary: `Updated page texts: ${Object.keys(incoming).join(", ")}` });
  response.status(204).end();
});
