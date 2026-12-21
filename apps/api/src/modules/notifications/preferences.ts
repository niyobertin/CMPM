import { notificationChannels, preferenceDefaults, type NotificationCategory, type NotificationChannel } from "@cmp/shared/notifications";
import { In } from "typeorm";
import { dataSource } from "../../data-source";
import { NotificationPreference } from "../../entities";

export type OwnerType = "staff" | "sponsor";
export type PreferenceMap = Record<string, Record<NotificationChannel, boolean>>;

const prefs = () => dataSource.getRepository(NotificationPreference);

/** Whether this owner wants `channel` for `category`. No saved row = the default (in-app and email on, SMS off). */
export async function channelEnabled(ownerType: OwnerType, ownerId: string, category: NotificationCategory, channel: NotificationChannel): Promise<boolean> {
  const row = await prefs().findOneBy({ ownerType, ownerId, category, channel });
  return row ? row.enabled : preferenceDefaults[channel];
}

/** Which of `ownerIds` want `channel` for `category` (one query, used when fanning an event out). */
export async function allowedOwners(ownerType: OwnerType, category: NotificationCategory, channel: NotificationChannel, ownerIds: string[]): Promise<Set<string>> {
  if (ownerIds.length === 0) return new Set();
  const rows = await prefs().findBy({ ownerType, category, channel, ownerId: In(ownerIds) });
  const explicit = new Map(rows.map((row) => [row.ownerId, row.enabled]));
  return new Set(ownerIds.filter((id) => explicit.get(id) ?? preferenceDefaults[channel]));
}

export async function ownerPreferences(ownerType: OwnerType, ownerId: string, categories: readonly NotificationCategory[]): Promise<PreferenceMap> {
  const rows = await prefs().findBy({ ownerType, ownerId });
  const result: PreferenceMap = {};
  for (const category of categories) {
    result[category] = Object.fromEntries(notificationChannels.map((channel) => [channel, rows.find((r) => r.category === category && r.channel === channel)?.enabled ?? preferenceDefaults[channel]])) as Record<NotificationChannel, boolean>;
  }
  return result;
}

export async function savePreference(ownerType: OwnerType, ownerId: string, category: NotificationCategory, channel: NotificationChannel, enabled: boolean): Promise<void> {
  await prefs().upsert({ ownerType, ownerId, category, channel, enabled }, ["ownerType", "ownerId", "category", "channel"]);
}

/** True only when the owner saved an explicit "off" (used for transactional messages, which default to on). */
export async function optedOut(ownerType: OwnerType, ownerId: string, category: NotificationCategory, channel: NotificationChannel): Promise<boolean> {
  const row = await prefs().findOneBy({ ownerType, ownerId, category, channel });
  return row?.enabled === false;
}
