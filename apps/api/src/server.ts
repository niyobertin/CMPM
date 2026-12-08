import { config } from "./config";
import { dataSource } from "./data-source";
import { createApp } from "./app";
import { startReceiptSender } from "./modules/notifications/sender";

async function main() {
  await dataSource.initialize();
  if (process.env.RUN_MIGRATIONS === "1") await dataSource.runMigrations();
  startReceiptSender();
  createApp().listen(config.port, () => console.log(`CMP API listening on http://localhost:${config.port}`));
}

main().catch((error) => {
  console.error("API failed to start", error);
  process.exit(1);
});
