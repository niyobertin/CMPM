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
  if (process.env.RUN_MIGRATIONS === "1") await dataSource.runMigrations();
  startReceiptSender();
  startPaymentExpiry();
  const email = { smtp: "sent by SMTP", preview: "saved as files in .mail/ (not delivered)", off: "NOT configured: nothing is sent" }[emailMode()];
  createApp().listen(config.port, () => console.log(`CMP API listening on http://localhost:${config.port} · email ${email}`));
  warnIfPaymentsInTestMode();
  warnIfNoImageStorage();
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
