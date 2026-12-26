import { isLocale } from "@cmp/shared/locales";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { requireInternalKey } from "../../auth/middleware";
import { rateLimit } from "../../lib/rate-limit";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "../../auth/password";
import { dataSource } from "../../data-source";
import { Donor } from "../../entities";
import { HttpError, parse } from "../../lib/http";
import { googleAuthUrl, googleEnabled, googleProfile } from "./google";
import { accounts, consumeToken, emailLink, ensureVerifiedAccount, hashToken, startSession, tokens } from "./sponsor-auth.service";
import { ensureSponsorDonor } from "./sponsor-profile.service";

const email = z.email("Please enter a valid email address.").trim().toLowerCase().max(200);
const password = z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(200);
const locale = z.string().default("en").transform((value) => (isLocale(value) ? value : "en"));
const token = z.string().min(20).max(200);

/**
 * Sponsor accounts (called by the website's server). Answers never reveal whether an email has an
 * account or has given before, except a wrong-password answer, which is the same for both cases.
 */
export const sponsorAuthRoutes = Router();
sponsorAuthRoutes.use("/sponsor", requireInternalKey);
/** Sign-in, sign-up and password emails: limited per visitor to stop guessing and email floods. */
const signInLimit = rateLimit({ name: "sponsor-auth", max: 10, windowMinutes: 10 });
for (const path of ["/sponsor/register", "/sponsor/password-login", "/sponsor/login", "/sponsor/forgot", "/sponsor/reset", "/sponsor/session", "/sponsor/link", "/sponsor/resend-verification"]) sponsorAuthRoutes.post(path, signInLimit);

/** New account: saved unconfirmed, and a confirmation link is emailed. Existing accounts get a "you already have one" email. */
sponsorAuthRoutes.post("/sponsor/register", async (request, response) => {
  const input = parse(z.object({ name: z.string().trim().min(2, "Please enter your name.").max(120), email, password, locale }), request.body);
  const existing = await accounts().findOneBy({ email: input.email });
  if (existing?.emailVerifiedAt) {
    await emailLink(input.email, "exists", input.locale);
  } else {
    const passwordHash = await hashPassword(input.password);
    if (existing) await accounts().update(existing.id, { name: input.name, passwordHash, locale: input.locale });
    else await accounts().insert({ email: input.email, name: input.name, passwordHash, locale: input.locale });
    const saved = await accounts().findOneByOrFail({ email: input.email });
    if (!existing) await ensureSponsorDonor(saved);
    await emailLink(input.email, "verify", input.locale);
  }
  response.status(201).json({ ok: true });
});

sponsorAuthRoutes.post("/sponsor/password-login", async (request, response) => {
  const input = parse(z.object({ email, password: z.string().min(1).max(200) }), request.body);
  const account = await accounts().createQueryBuilder("a").addSelect("a.passwordHash").where("a.email = :email", { email: input.email }).getOne();
  const valid = account?.passwordHash ? await verifyPassword(input.password, account.passwordHash) : false;
  if (!account || !valid) throw new HttpError(401, "Email or password is incorrect.");
  if (!account.emailVerifiedAt) throw new HttpError(403, "Please confirm your email first.", { email: "unverified" });
  if (!account.active || account.archivedAt) throw new HttpError(403, "This sponsor account is deactivated. Please contact the ministry.");
  response.json(await startSession(account.email));
});

/** Sends the confirmation link again. The answer is the same whether or not there is anything to confirm. */
sponsorAuthRoutes.post("/sponsor/resend-verification", async (request, response) => {
  const input = parse(z.object({ email, locale }), request.body);
  const account = await accounts().findOneBy({ email: input.email });
  if (account && !account.emailVerifiedAt) await emailLink(input.email, "verify", input.locale);
  response.json({ ok: true });
});

/** Passwordless: emails a one-time sign-in link to an account holder or past donor. */
sponsorAuthRoutes.post("/sponsor/login", async (request, response) => {
  const input = parse(z.object({ email, locale }), request.body);
  const known = (await accounts().existsBy({ email: input.email })) || (await dataSource.getRepository(Donor).existsBy({ email: input.email }));
  if (known) await emailLink(input.email, "login", input.locale);
  response.json({ ok: true });
});

async function sessionFromEmailToken(token: string, kinds: ("login" | "verify" | "link")[]) {
  const { email: owner, kind } = await consumeToken(token, kinds);
  const account = await ensureVerifiedAccount(owner);
  if (!account.active || account.archivedAt) throw new HttpError(403, "This sponsor account is deactivated. Please contact the ministry.");
  // The invitation proves email ownership: record the guest-profile link (never the token itself).
  if (kind === "link") {
    const donor = await dataSource.getRepository(Donor).findOneBy({ sponsorAccountId: account.id });
    await audit({
      userId: null,
      action: "link",
      entity: "sponsor",
      entityId: donor?.id,
      summary: `Verified email and linked guest sponsor history for ${owner}`,
    });
  }
  return startSession(owner);
}

/** Target of emailed sign-in and confirmation links: uses the link once and starts a session. */
sponsorAuthRoutes.post("/sponsor/session", async (request, response) => {
  const input = parse(z.object({ token }), request.body);
  response.json(await sessionFromEmailToken(input.token, ["link", "login", "verify"]));
});

/**
 * Target of an admin invitation link: the single-use, expiring token proves the sponsor owns the
 * email, so the existing guest profile is linked to a verified account without creating a duplicate.
 */
sponsorAuthRoutes.post("/sponsor/link", async (request, response) => {
  const input = parse(z.object({ token }), request.body);
  response.json(await sessionFromEmailToken(input.token, ["link", "verify", "login"]));
});

sponsorAuthRoutes.post("/sponsor/forgot", async (request, response) => {
  const input = parse(z.object({ email, locale }), request.body);
  if (await accounts().existsBy({ email: input.email })) await emailLink(input.email, "reset", input.locale);
  response.json({ ok: true });
});

/** New password from an emailed reset link. Also confirms the email, and ends every other session. */
sponsorAuthRoutes.post("/sponsor/reset", async (request, response) => {
  const input = parse(z.object({ token, password }), request.body);
  const { email: owner } = await consumeToken(input.token, ["reset"]);
  const account = await ensureVerifiedAccount(owner);
  await accounts().update(account.id, { passwordHash: await hashPassword(input.password) });
  await tokens().delete({ email: owner, kind: "session" });
  response.json(await startSession(owner));
});

sponsorAuthRoutes.get("/sponsor/google/url", (request, response) => {
  if (!googleEnabled()) throw new HttpError(404, "Google sign-in is not configured.");
  const input = parse(z.object({ state: z.string().min(16).max(200), challenge: z.string().min(43).max(128) }), request.query);
  response.json({ url: googleAuthUrl(input.state, input.challenge) });
});

/** Google callback: the website passes the code and its PKCE verifier; the account is found by Google id, then email. */
sponsorAuthRoutes.post("/sponsor/google", async (request, response) => {
  if (!googleEnabled()) throw new HttpError(404, "Google sign-in is not configured.");
  const input = parse(z.object({ code: z.string().min(1).max(2000), verifier: z.string().min(43).max(128), locale }), request.body);
  const profile = await googleProfile(input.code, input.verifier);
  const linked = await accounts().findOneBy({ googleId: profile.sub });
  if (linked) {
    response.json(await startSession(linked.email));
    return;
  }
  const account = await ensureVerifiedAccount(profile.email, profile.name, input.locale);
  await accounts().update(account.id, { googleId: profile.sub });
  response.json(await startSession(account.email));
});

sponsorAuthRoutes.post("/sponsor/logout", async (request, response) => {
  const header = request.get("authorization") ?? "";
  if (header.startsWith("Bearer ")) await tokens().delete({ id: hashToken(header.slice(7)), kind: "session" });
  response.status(204).end();
});
