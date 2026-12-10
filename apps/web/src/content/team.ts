import { getPublishedEntries } from "@/cms/store";
import { pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { getLocale } from "@/i18n/dictionaries";
import { toOptionalPhoto } from "./photo";
import type { TeamMember } from "./types";

type TeamData = { name: LocalizedText; role: LocalizedText; email?: string; phone?: string; photo: LocalizedPhoto | null };

export async function getTeam(): Promise<TeamMember[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<TeamData>("team"), getLocale()]);
  return entries.map(({ slug, data }) => ({
    slug,
    name: pick(data.name, locale),
    role: pick(data.role, locale),
    email: data.email || undefined,
    phone: data.phone || undefined,
    photo: toOptionalPhoto(data.photo, locale),
  }));
}
