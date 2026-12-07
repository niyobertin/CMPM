import "reflect-metadata";
import { DataSource } from "typeorm";
import { config } from "./config";
import { entities } from "./entities";
import { migrations } from "./migrations";

/** The single PostgreSQL connection used by the API, the CLI (migrations) and the seed script. */
export const dataSource = new DataSource({
  type: "postgres",
  url: config.databaseUrl,
  entities,
  migrations,
  synchronize: false,
  logging: ["error", "warn"],
});
