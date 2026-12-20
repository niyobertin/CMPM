import { seedContent } from "@cmp/shared/seed/index";
import { getPublishedEntries } from "@/cms/store";
import { pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { getLocale } from "@/i18n/dictionaries";
import { toOptionalPhoto } from "./photo";
import type { TeamMember } from "./types";

type TeamData = { name: LocalizedText; role: LocalizedText; email?: string; phone?: string; photo: LocalizedPhoto | null };
type TeamEntry = { slug: string; data: TeamData };

/** The built-in leadership list. Always shown, even on a deployment whose API has no team entries. */
const builtInTeam = seedContent.team as unknown as TeamEntry[];

/** Members hidden on every deployment, whatever the API returns. */
const removedSlugs = new Set(["niyonkuru-bertin", "bertin-niyonkuru", "davis-mulz"]);
const removedName = /(niyonkuru\s+bertin|bertin\s+niyonkuru|davis\s+mulz)/i;

function isRemoved({ slug, data }: TeamEntry): boolean {
  if (removedSlugs.has(slug)) return true;
  return Object.values(data.name ?? {}).some((name) => typeof name === "string" && removedName.test(name));
}

/** Built-in leaders first (API edits override by slug), then any extra people added in the dashboard. */
function mergeWithBuiltIn(entries: TeamEntry[]): TeamEntry[] {
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const builtInSlugs = new Set(builtInTeam.map((entry) => entry.slug));
  return [...builtInTeam.map((entry) => bySlug.get(entry.slug) ?? entry), ...entries.filter((entry) => !builtInSlugs.has(entry.slug))];
}

export async function getTeam(): Promise<TeamMember[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<TeamData>("team"), getLocale()]);
  return mergeWithBuiltIn(entries)
    .filter((entry) => !isRemoved(entry))
    .map(({ slug, data }) => ({
      slug,
      name: pick(data.name, locale),
      role: pick(data.role, locale),
      email: data.email || undefined,
      phone: data.phone || undefined,
      photo: toOptionalPhoto(data.photo, locale),
    }));
}
