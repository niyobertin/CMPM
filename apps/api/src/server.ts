import { config } from "./config";
import { warnIfNoImageStorage } from "./modules/media/storage";
import { dataSource } from "./data-source";
import { createApp } from "./app";
import { startPaymentExpiry } from "./modules/donations/expiry";
import { paypackConfigFromEnv } from "./modules/donations/providers/paypack";
import { emailMode } from "./modules/email/mailer";
import { startReceiptSender } from "./modules/notifications/sender";

async function main() {
  await dataSource.initialize();
  await applyPendingMigrations();
  startReceiptSender();
  startPaymentExpiry();
  const email = { smtp: "sent by SMTP", preview: "saved as files in .mail/ (not delivered)", off: "NOT configured: nothing is sent" }[emailMode()];
  createApp().listen(config.port, () => console.log(`CMP API listening on http://localhost:${config.port} · email ${email}`));
  warnIfPaymentsInTestMode();
  warnIfNoImageStorage();
}

/**
 * Brings the schema up to date on every start. TypeORM only runs migrations it has not recorded yet, so
 * existing tables and rows are left alone and only what is missing is added. Set RUN_MIGRATIONS=0 to skip.
 * If a migration fails the transaction rolls back and the API refuses to start rather than run on a half-updated schema.
 */
async function applyPendingMigrations() {
  if (process.env.RUN_MIGRATIONS === "0") return;
  const applied = await dataSource.runMigrations();
  if (applied.length) console.log(`Applied ${applied.length} database migration(s): ${applied.map((m) => m.name).join(", ")}`);
}

/** A live site with Paypack in test mode takes no money and hides every gift from finance: say so loudly. */
function warnIfPaymentsInTestMode() {
  const paypack = paypackConfigFromEnv();
  if (config.isProduction && paypack && paypack.mode !== "production") {
    console.warn("WARNING: PAYPACK_MODE is not 'production'. Mobile-money gifts are test payments and move no money.");
  }
}

main().catch((error) => {
  console.error("API failed to start", error);
  process.exit(1);
});
