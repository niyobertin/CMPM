/**
 * Loads the built-in content, the photo library and the first administrator.
 * Safe to run again: existing rows are left untouched.   pnpm --filter api seed
 * In the production container: ADMIN_EMAIL=… ADMIN_PASSWORD=… node dist/seed.js
 * Development: SEED_TEST_SPONSOR=1 also creates a confirmed test sponsor (see seedTestSponsor).
 * Forgotten admin password: add ADMIN_RESET=1 to set it again (the account is also reactivated).
 */
import { L } from "@cmp/shared/localized";
import { contentTypes } from "@cmp/shared/resources";
import { partnersSeed } from "@cmp/shared/seed/community";
import { seedContent } from "@cmp/shared/seed/index";
import { photos } from "@cmp/shared/seed/photos";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/auth/password";
import { dataSource } from "../src/data-source";
import { ContentEntry, Media, SponsorAccount, User } from "../src/entities";

async function seedEntries() {
  for (const type of contentTypes) {
    const rows = seedContent[type].map((entry) => ({ ...entry, type, status: "published" as const }));
    if (rows.length === 0) continue;
    const result = await dataSource.createQueryBuilder().insert().into(ContentEntry).values(rows as never).orIgnore().execute();
    console.log(`  ${type}: ${result.identifiers.filter(Boolean).length} new of ${rows.length}`);
  }
}

async function seedMedia() {
  const library = [
    ...Object.values(photos).map((photo) => ({ url: photo.src, alt: L(photo.alt) })),
    ...partnersSeed.filter((p) => p.logo).map((p) => ({ url: p.logo!, alt: L(`${p.name} logo`) })),
  ];
  await dataSource.createQueryBuilder().insert().into(Media).values(library).orIgnore().execute();
  console.log(`  media: ${library.length} built-in images`);
}

/** Creates the first administrator; with ADMIN_RESET=1, sets the password of ADMIN_EMAIL instead. */
async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const repo = dataSource.getRepository(User);
  const reset = process.env.ADMIN_RESET === "1";
  if (!reset && (await repo.count()) > 0) {
    const admins = await repo.find({ where: { role: "admin" }, select: { email: true } });
    return console.log(`  users: already set up (admin: ${admins.map((a) => a.email).join(", ") || "none"}). To set a password: ADMIN_RESET=1`);
  }
  if (!email || password.length < MIN_PASSWORD_LENGTH) {
    return console.warn(`  users: set ADMIN_EMAIL and ADMIN_PASSWORD (${MIN_PASSWORD_LENGTH}+ characters) to create the first administrator`);
  }
  const passwordHash = await hashPassword(password);
  const existing = await repo.findOne({ where: { email } });
  if (existing) {
    await repo.update(existing.id, { passwordHash, active: true });
    return console.log(`  users: new password set for ${email}`);
  }
  await repo.insert({ email, name: "Administrator", role: "admin", passwordHash });
  console.log(`  users: created administrator ${email}`);
}

/** Development only (SEED_TEST_SPONSOR=1): a confirmed sponsor account, so the sponsor portal can be tried without email. */
const TEST_SPONSOR = { email: "sponsor.dev@cmp.test", name: "Dev Sponsor", password: "CmpDev-Sponsor-2026" };

async function seedTestSponsor() {
  if (process.env.SEED_TEST_SPONSOR !== "1") return;
  if (process.env.NODE_ENV === "production") return console.warn("  sponsor: test sponsor is never created in production");
  const repo = dataSource.getRepository(SponsorAccount);
  if (await repo.existsBy({ email: TEST_SPONSOR.email })) return console.log(`  sponsor: ${TEST_SPONSOR.email} already exists`);
  const { email, name, password } = TEST_SPONSOR;
  await repo.insert({ email, name, passwordHash: await hashPassword(password), emailVerifiedAt: new Date() });
  console.log(`  sponsor: created ${email} (password in scripts/seed.ts)`);
}

async function main() {
  await dataSource.initialize();
  console.log("Seeding…");
  await seedEntries();
  await seedMedia();
  await seedAdmin();
  await seedTestSponsor();
  await dataSource.destroy();
  console.log("Done.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
