import { config } from "./config";
import { dataSource } from "./data-source";
import { createApp } from "./app";
import { emailMode } from "./modules/email/mailer";
import { startReceiptSender } from "./modules/notifications/sender";

async function main() {
  await dataSource.initialize();
  if (process.env.RUN_MIGRATIONS === "1") await dataSource.runMigrations();
  startReceiptSender();
  const email = { smtp: "sent by SMTP", preview: "saved as files in .mail/ (not delivered)", off: "NOT configured: nothing is sent" }[emailMode()];
  createApp().listen(config.port, () => console.log(`CMP API listening on http://localhost:${config.port} · email ${email}`));
}

main().catch((error) => {
  console.error("API failed to start", error);
  process.exit(1);
});
