/** Environment configuration, read once at start-up. See .env.example. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See apps/api/.env.example.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  isProduction: process.env.NODE_ENV === "production",
  /** Origins allowed to call the API from a browser (the web app). */
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000").split(",").map((origin) => origin.trim()),
  /** Public URL of this API, used for payment callbacks and local media links. */
  publicUrl: process.env.API_PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 4000}`,
  /** Public URL of the website, used in receipts and sponsorship links. */
  siteUrl: process.env.SITE_URL ?? "http://localhost:3000",
  /** Shared secret the web server sends with every request (server-to-server). */
  internalKey: process.env.INTERNAL_API_KEY ?? "",
  uploadDir: process.env.UPLOAD_DIR ?? ".uploads",
};
