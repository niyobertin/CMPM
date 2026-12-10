/**
 * Daily off-site database backup: pg_dump, then upload to S3-compatible storage.
 *   Production image (Render cron):  node dist/backup.js
 *   Locally:                         pnpm --filter api backup
 * Needs DATABASE_URL and BACKUP_S3_* (see .env.example). Exits non-zero on any failure so the
 * cron run shows as failed. Retention is a lifecycle rule on the bucket (e.g. delete after 30 days).
 */
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { s3TargetFromEnv, uploadObject } from "../src/lib/s3-upload";

const run = promisify(execFile);

async function dumpDatabase(databaseUrl: string): Promise<Buffer> {
  const folder = await mkdtemp(path.join(tmpdir(), "cmp-backup-"));
  const file = path.join(folder, "cmp.dump");
  try {
    await run("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", `--file=${file}`, databaseUrl]);
    return await readFile(file);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const target = s3TargetFromEnv();
  if (!databaseUrl) throw new Error("Set DATABASE_URL.");
  if (!target) throw new Error("Set BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_ACCESS_KEY_ID and BACKUP_S3_SECRET_ACCESS_KEY.");

  const dump = await dumpDatabase(databaseUrl);
  const key = `cmp/cmp-${new Date().toISOString().replace(/[:.]/g, "-")}.dump`;
  const sha256 = await uploadObject(target, key, dump);
  console.log(`Backup uploaded: ${target.bucket}/${key} (${dump.length} bytes, sha256 ${sha256})`);
}

main().catch((error) => {
  console.error("Backup failed:", (error as Error).message);
  process.exitCode = 1;
});
