import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { brands, countryFromHeaders, defaultRegion, regionForCountry, resolveRegion } from "@cmp/shared/region";

const headers = (values: Record<string, string>) => (name: string) => values[name] ?? null;

describe("regional branding", () => {
  test("Rwanda sees the Ministry and everywhere else sees International", () => {
    assert.equal(brands[regionForCountry("RW")].name, "Comfort My People Ministry");
    assert.equal(brands[regionForCountry("rw")].name, "Comfort My People Ministry");
    for (const country of ["US", "KE", "FR", "CD"]) assert.equal(brands[regionForCountry(country)].name, "Comfort My People International");
  });

  test("failed or missing detection falls back to International", () => {
    assert.equal(defaultRegion, "international");
    assert.equal(regionForCountry(null), "international");
    assert.equal(regionForCountry(undefined), "international");
    assert.equal(resolveRegion({}).region, "international");
    assert.equal(resolveRegion({ saved: "nonsense", cachedCountry: "not a country", headerCountry: "ZZZ" }).region, "international");
  });

  test("reads the country from the hosting platform's headers and ignores unusable values", () => {
    assert.equal(countryFromHeaders(headers({ "x-vercel-ip-country": "RW" })), "RW");
    assert.equal(countryFromHeaders(headers({ "cf-ipcountry": "rw" })), "RW");
    assert.equal(countryFromHeaders(headers({ "x-vercel-ip-country": "XX" })), null);
    assert.equal(countryFromHeaders(headers({ "cf-ipcountry": "T1" })), null);
    assert.equal(countryFromHeaders(headers({ "x-vercel-ip-country": "<script>" })), null);
    assert.equal(countryFromHeaders(headers({})), null);
  });

  test("the visitor's own choice beats the cached country, which beats the request header", () => {
    assert.equal(resolveRegion({ saved: "international", cachedCountry: "RW", headerCountry: "RW" }).region, "international");
    assert.equal(resolveRegion({ saved: "rwanda", cachedCountry: "US", headerCountry: "US" }).region, "rwanda");
    assert.equal(resolveRegion({ cachedCountry: "RW", headerCountry: "US" }).region, "rwanda");
    assert.equal(resolveRegion({ headerCountry: "RW" }).region, "rwanda");
  });

  test("a country the visitor picked decides the region over everything else", () => {
    assert.equal(resolveRegion({ savedCountry: "FR", saved: "rwanda", cachedCountry: "RW", headerCountry: "RW" }).region, "international");
    assert.equal(resolveRegion({ savedCountry: "rw", cachedCountry: "US", headerCountry: "US" }).region, "rwanda");
    assert.equal(resolveRegion({ savedCountry: "nonsense", headerCountry: "RW" }).region, "rwanda");
  });

  test("a country is cached only when it was newly read from the request", () => {
    assert.equal(resolveRegion({ headerCountry: "RW" }).country, "RW");
    assert.equal(resolveRegion({ cachedCountry: "RW", headerCountry: "RW" }).country, null);
    assert.equal(resolveRegion({ saved: "rwanda", headerCountry: "RW" }).country, null);
    assert.equal(resolveRegion({}).country, null);
  });

  test("every brand names itself with the right word", () => {
    assert.match(brands.rwanda.name, /Ministry$/);
    assert.match(brands.international.name, /International$/);
    assert.notEqual(brands.rwanda.abbreviation, brands.international.abbreviation);
  });
});

import { campaignStatus, inCampaignFilter } from "@cmp/shared/campaigns";

describe("campaign groups", () => {
  const today = "2026-12-14";

  test("a campaign is upcoming, active or completed by its dates", () => {
    assert.equal(campaignStatus({}, today), "active"); // no dates: always open, as before
    assert.equal(campaignStatus({ endsOn: today }, today), "active"); // the end date itself is still open
    assert.equal(campaignStatus({ endsOn: "2026-12-13" }, today), "completed");
    assert.equal(campaignStatus({ startsOn: "2026-12-15" }, today), "upcoming");
    assert.equal(campaignStatus({ startsOn: today, endsOn: "2026-12-31" }, today), "active");
    assert.equal(campaignStatus({ startsOn: "2026-01-01", endsOn: "2026-02-01" }, today), "completed");
  });

  test("each menu group lists the right campaigns", () => {
    assert.equal(inCampaignFilter("all", "completed", false), true);
    assert.equal(inCampaignFilter("active", "active", false), true);
    assert.equal(inCampaignFilter("active", "upcoming", false), false);
    assert.equal(inCampaignFilter("upcoming", "upcoming", true), true);
    assert.equal(inCampaignFilter("completed", "completed", false), true);
    assert.equal(inCampaignFilter("completed", "active", false), false);
  });

  test("emergency appeals are flagged campaigns that have not finished", () => {
    assert.equal(inCampaignFilter("emergency", "active", true), true);
    assert.equal(inCampaignFilter("emergency", "upcoming", true), true);
    assert.equal(inCampaignFilter("emergency", "completed", true), false);
    assert.equal(inCampaignFilter("emergency", "active", false), false);
  });
});
