/**
 * Loads the built-in content, the photo library and the first administrator.
 * Safe to run again: existing rows are left untouched.   pnpm --filter api seed
 * In the production container: ADMIN_EMAIL=… ADMIN_PASSWORD=… node dist/seed.js
 */
import { L } from "@cmp/shared/localized";
import { contentTypes } from "@cmp/shared/resources";
import { partnersSeed } from "@cmp/shared/seed/community";
import { seedContent } from "@cmp/shared/seed/index";
import { photos } from "@cmp/shared/seed/photos";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/auth/password";
import { dataSource } from "../src/data-source";
import { ContentEntry, Media, User } from "../src/entities";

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

async function seedAdmin() {
  if ((await dataSource.getRepository(User).count()) > 0) return console.log("  users: already set up");
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < MIN_PASSWORD_LENGTH) {
    return console.warn(`  users: set ADMIN_EMAIL and ADMIN_PASSWORD (${MIN_PASSWORD_LENGTH}+ characters) to create the first administrator`);
  }
  await dataSource.getRepository(User).insert({ email, name: "Administrator", role: "admin", passwordHash: await hashPassword(password) });
  console.log(`  users: created administrator ${email}`);
}

async function main() {
  await dataSource.initialize();
  console.log("Seeding…");
  await seedEntries();
  await seedMedia();
  await seedAdmin();
  await dataSource.destroy();
  console.log("Done.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
