import { sponsorInputSchema, sponsorUpdateSchema } from "@cmp/shared/sponsorship-admin";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donor, SponsorAccount, SponsorToken } from "../../entities";
import { toCsv } from "@cmp/shared/csv";
import { badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { rateLimit } from "../../lib/rate-limit";
import {
  allSponsorRows,
  assertEmailAvailable,
  exportSponsors,
  listSponsors,
  readSponsorFilters,
  sponsorById,
  sponsorDetail,
  syncSponsorProfiles,
} from "./admin-sponsors.service";
import { emailLink } from "./sponsor-auth.service";

const donors = () => dataSource.getRepository(Donor);
const accounts = () => dataSource.getRepository(SponsorAccount);

export const adminSponsorRoutes = Router();
const read = requirePermission("sponsorship:read");
const write = requirePermission("sponsorship:write");

/**
 * Sponsor list. With no query parameters the legacy account summary array is returned for older
 * clients; with any query (the dashboard always sends ?page=1) the unified paged sponsor list,
 * including registered and guest sponsors, is returned with its summary cards.
 */
adminSponsorRoutes.get("/sponsors", read, async (request, response) => {
  if (Object.keys(request.query).length === 0) {
    const rows = await allSponsorRows();
    response.json(
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        locale: row.locale,
        verified: row.verified,
        google: row.google,
        createdAt: row.createdAt,
        lastLoginAt: row.lastLoginAt,
        children: row.children,
        gifts: row.gifts,
        lastGiftAt: row.lastGiftAt,
        given: row.given,
      })),
    );
    return;
  }
  response.json(await listSponsors(readSponsorFilters(request.query)));
});

adminSponsorRoutes.get("/sponsors.csv", read, async (request, response) => {
  const user = currentUser(request);
  const filters = readSponsorFilters(request.query);
  const rows = await exportSponsors(filters);
  await audit({ userId: user.id, action: "export", entity: "sponsor", summary: `Exported ${rows.length} sponsors` });
  const header = [
    "sponsor_id", "name", "email", "phone", "country", "account_type", "status", "email_verified",
    "children", "active_children", "gifts", "paid_usd_minor", "paid_rwf_minor", "monthly_usd_minor", "monthly_rwf_minor",
    "pending_attempts", "last_gift", "joined",
  ];
  const amount = (totals: { currency: string; amountMinor: number }[], currency: string) => totals.find((item) => item.currency === currency)?.amountMinor ?? 0;
  const lines = rows.map((row) => [
    row.id,
    row.name,
    row.email,
    row.phone,
    row.country,
    row.accountType,
    row.status,
    row.verified,
    row.children,
    row.activeChildren,
    row.gifts,
    amount(row.given, "USD"),
    amount(row.given, "RWF"),
    amount(row.monthlyPledges, "USD"),
    amount(row.monthlyPledges, "RWF"),
    row.pendingAttempts,
    row.lastGiftAt ? new Date(row.lastGiftAt).toISOString() : "",
    new Date(row.createdAt).toISOString(),
  ]);
  response.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-sponsors.csv"' }).send(toCsv([header, ...lines]));
});

adminSponsorRoutes.get("/sponsors/:id", read, async (request, response) => {
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsor not found");
  response.json(await sponsorDetail(id));
});

adminSponsorRoutes.post("/sponsors", write, async (request, response) => {
  const user = currentUser(request);
  const input = parse(sponsorInputSchema, request.body);
  await assertEmailAvailable(input.email);
  const donor = await donors().save(donors().create({
    type: input.organization ? "organization" : "individual",
    name: input.name,
    organization: input.organization,
    email: input.email,
    phone: input.phone,
    country: input.country,
    locale: input.locale,
    notes: input.notes,
    isSponsor: true,
    sponsorAccountId: null,
  }));
  await audit({ userId: user.id, action: "create", entity: "sponsor", entityId: donor.id, summary: `Added guest sponsor ${donor.name}` });
  response.status(201).json(await sponsorById(donor.id));
});

adminSponsorRoutes.patch("/sponsors/:id", write, async (request, response) => {
  const user = currentUser(request);
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsor not found");
  const before = await sponsorById(id);
  const input = parse(sponsorUpdateSchema, request.body);
  const donor = await donors().findOneBy({ id: before.id });
  if (!donor) throw notFound("Sponsor not found");
  if (input.email !== undefined && input.email !== donor.email) await assertEmailAvailable(input.email, donor.id);
  const account = donor.sponsorAccountId ? await accounts().findOneBy({ id: donor.sponsorAccountId }) : null;
  const now = new Date();

  if (input.name !== undefined) donor.name = input.name;
  if (input.email !== undefined) donor.email = input.email;
  if (input.phone !== undefined) donor.phone = input.phone;
  if (input.country !== undefined) donor.country = input.country;
  if (input.locale !== undefined) donor.locale = input.locale;
  if (input.organization !== undefined) {
    donor.organization = input.organization;
    donor.type = input.organization ? "organization" : "individual";
  }
  if (input.notes !== undefined) donor.notes = input.notes;

  if (input.archived !== undefined) {
    donor.archivedAt = input.archived ? now : null;
    if (account) {
      account.archivedAt = input.archived ? now : null;
      account.active = input.archived ? false : true;
    }
  }
  if (input.active !== undefined) {
    if (account) {
      account.active = input.active;
      if (!input.active) await dataSource.getRepository(SponsorToken).delete({ email: account.email, kind: "session" });
    } else {
      donor.archivedAt = input.active ? null : now;
    }
  }
  await donors().save(donor);
  if (account) {
    if (input.name !== undefined) account.name = input.name;
    if (input.email !== undefined) account.email = input.email!;
    if (input.locale !== undefined) account.locale = input.locale;
    await accounts().save(account);
  }
  const changes = [
    input.name !== undefined && input.name !== before.name ? `name` : null,
    input.email !== undefined && input.email !== before.email ? "email" : null,
    input.archived !== undefined ? (input.archived ? "archived" : "restored") : null,
    input.active !== undefined ? (input.active ? "activated" : "deactivated") : null,
  ].filter(Boolean);
  await audit({ userId: user.id, action: "update", entity: "sponsor", entityId: donor.id, summary: `Updated sponsor ${donor.name}${changes.length ? ` (${changes.join(", ")})` : ""}` });
  response.json(await sponsorById(donor.id));
});

/** Sponsors are never deleted because their financial history must stay intact; this archives safely. */
adminSponsorRoutes.delete("/sponsors/:id", write, async (request, response) => {
  const user = currentUser(request);
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsor not found");
  const sponsor = await sponsorById(id);
  const now = new Date();
  await donors().update(sponsor.id, { archivedAt: now });
  if (sponsor.accountId) {
    await accounts().update(sponsor.accountId, { archivedAt: now, active: false });
    if (sponsor.email) await dataSource.getRepository(SponsorToken).delete({ email: sponsor.email, kind: "session" });
  }
  await audit({ userId: user.id, action: "update", entity: "sponsor", entityId: sponsor.id, summary: `Archived sponsor ${sponsor.name} (history kept)` });
  response.status(204).end();
});

/** Emails a single-use, 30-minute link. Consuming it proves email ownership and links the guest profile. */
adminSponsorRoutes.post("/sponsors/:id/invite", write, rateLimit({ name: "sponsor-invite", max: 20, windowMinutes: 10 }), async (request, response) => {
  const user = currentUser(request);
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsor not found");
  const sponsor = await sponsorById(id);
  if (!sponsor.email) throw badRequest("Add an email address before inviting this sponsor.", { email: "This sponsor has no email address." });
  await emailLink(sponsor.email, "link", sponsor.locale || "en");
  await audit({ userId: user.id, action: "invite", entity: "sponsor", entityId: sponsor.id, summary: `Sent a sponsor portal invitation to ${sponsor.email}` });
  response.json({ ok: true, email: sponsor.email });
});

/** Internal helper for tests/tools: make sure account profiles exist. */
adminSponsorRoutes.post("/sponsors/sync", write, async (_request, response) => {
  await syncSponsorProfiles();
  response.json({ ok: true });
});

// Kept for type completeness: querying sponsor rows directly.
export { allSponsorRows };
export const inviteSchema = z.object({ locale: z.string().optional() });
