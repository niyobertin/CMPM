/**
 * Loads the built-in content, the photo library and the first administrator into the database.
 * Safe to run again: existing rows are left untouched.
 *
 *   pnpm db:seed
 */
import { count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/auth/password";
import { L } from "../src/cms/localized";
import { contentTypes } from "../src/cms/resources";
import { seedContent } from "../src/cms/seed";
import { partnersSeed } from "../src/cms/seed/community";
import { photos } from "../src/content/photos";
import * as schema from "../src/db/schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first (see .env.example).");

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema });

async function seedEntries() {
  for (const type of contentTypes) {
    const rows = seedContent[type].map((entry) => ({ ...entry, type, status: "published" as const }));
    const inserted = await db.insert(schema.contentEntries).values(rows).onConflictDoNothing().returning();
    console.log(`  ${type}: ${inserted.length} new of ${rows.length}`);
  }
}

async function seedMedia() {
  const library = [
    ...Object.values(photos).map((photo) => ({ url: photo.src, alt: L(photo.alt) })),
    ...partnersSeed.filter((p) => p.logo).map((p) => ({ url: p.logo!, alt: L(`${p.name} logo`) })),
  ];
  const inserted = await db.insert(schema.media).values(library).onConflictDoNothing().returning();
  console.log(`  media: ${inserted.length} new of ${library.length}`);
}

async function seedAdmin() {
  const [{ total }] = await db.select({ total: count() }).from(schema.users);
  if (total > 0) return console.log("  users: already set up");

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < MIN_PASSWORD_LENGTH) {
    return console.warn(`  users: set ADMIN_EMAIL and ADMIN_PASSWORD (${MIN_PASSWORD_LENGTH}+ characters) to create the first administrator`);
  }
  const passwordHash = await hashPassword(password);
  await db.insert(schema.users).values({ email, name: "Administrator", role: "admin", passwordHash });
  console.log(`  users: created administrator ${email}`);
}

async function main() {
  console.log("Seeding…");
  await seedEntries();
  await seedMedia();
  await seedAdmin();
  console.log("Done.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.end());
