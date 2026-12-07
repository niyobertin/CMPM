import { isSettingsKey, settingsGroups, settingsKeys, type SettingsMap } from "@cmp/shared/settings";
import { dataSchema } from "@cmp/shared/validation";
import { Router } from "express";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Setting } from "../../entities";
import { notFound, param, parse } from "../../lib/http";

/** Every settings group merged over its defaults, so new fields always have a value. */
export async function readSettings(): Promise<SettingsMap> {
  const rows = await dataSource.getRepository(Setting).find();
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return Object.fromEntries(settingsKeys.map((key) => [key, { ...settingsGroups[key].defaults, ...stored[key] }])) as SettingsMap;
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
