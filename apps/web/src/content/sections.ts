import { campaignFilters, getCampaigns } from "./donations";
import { getEvents } from "./events";
import { getNewsPosts } from "./news";
import { getRegionalProgrammes } from "./programmes";

/** Public section addresses that currently have nothing to show this visitor. */
export async function getEmptySections(): Promise<Set<string>> {
  const campaignPages = campaignFilters.map((filter) => [filter === "all" ? "/campaigns" : `/campaigns/${filter}`, () => getCampaigns(filter)] as const);
  const sections = [["/programmes", getRegionalProgrammes], ["/news", () => getNewsPosts(1)], ["/events", getEvents], ...campaignPages] as const;
  // If a list cannot be read, keep its link: a hiccup must not strip the menu.
  const empty = await Promise.all(sections.map(async ([href, load]) => ((await load().then((items) => items.length === 0, () => false)) ? href : null)));
  return new Set(empty.filter((href) => href !== null));
}
