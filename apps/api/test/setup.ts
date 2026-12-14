/**
 * Test environment. Imported first by every test file so these values exist before the app's
 * modules read process.env. Uses its own database; never the development or live one.
 */
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/cmpm_api_test";
process.env.INTERNAL_API_KEY = "test-internal-key";
process.env.DONATION_SECRET = "test-donation-secret";
process.env.PAYMENTS_SIMULATOR = "1";
delete process.env.COUNT_TEST_GIFTS; // tests must not depend on a developer's local switch
process.env.SMS_SIMULATOR = "0";
process.env.MAIL_PREVIEW_DIR = ".mail-test";
for (const key of ["PAYPACK_CLIENT_ID", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "MTN_MOMO_SUBSCRIPTION_KEY", "AIRTEL_CLIENT_ID", "CLOUDINARY_URL", "SMTP_URL", "SMTP_HOST", "AT_USERNAME"]) delete process.env[key];
