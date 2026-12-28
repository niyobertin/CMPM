import { listPages } from "./lib/list-pages";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { requireAuth } from "./auth/middleware";
import { config } from "./config";
import { errorHandler } from "./lib/http";
import { authRoutes } from "./modules/auth/auth.routes";
import { adminAuditRoutes } from "./modules/audit/audit.routes";
import { adminCategoryRoutes, publicCategoryRoutes } from "./modules/categories/categories.routes";
import { adminContentRoutes, publicContentRoutes } from "./modules/content/content.routes";
import { adminDashboardRoutes } from "./modules/dashboard/dashboard.routes";
import { adminDonationRoutes, publicDonationRoutes } from "./modules/donations/donations.routes";
import { adminGiftRoutes, publicGiftRoutes } from "./modules/gifts/gifts.routes";
import { adminInboxRoutes, publicInboxRoutes } from "./modules/inbox/inbox.routes";
import { adminLetterRoutes } from "./modules/letters/letters.routes";
import { adminNotificationRoutes } from "./modules/notifications/notification.routes";
import { sponsorNotificationRoutes } from "./modules/notifications/sponsor.routes";
import { adminMediaRoutes, localMediaRoutes } from "./modules/media/media.routes";
import { adminSettingsRoutes, publicSettingsRoutes } from "./modules/settings/settings.routes";
import { adminReportRoutes } from "./modules/reports/reports.routes";
import { sponsorPortalRoutes } from "./modules/sponsorship/portal.routes";
import { sponsorAuthRoutes } from "./modules/sponsorship/sponsor-auth.routes";
import { adminRecordRoutes } from "./modules/sponsorship/records.routes";
import { sponsorProfileRoutes } from "./modules/sponsorship/profile.routes";
import { adminSponsorRoutes } from "./modules/sponsorship/sponsors.routes";
import { adminSponsorshipAgreementRoutes } from "./modules/sponsorship/sponsorships.routes";
import { adminSponsorshipRoutes, publicSponsorshipRoutes } from "./modules/sponsorship/sponsorship.routes";
import { adminSettlementRoutes } from "./modules/settlements/settlements.routes";
import { adminSearchRoutes } from "./modules/search/search.routes";
import { adminUserRoutes } from "./modules/users/users.routes";
import { dataSource } from "./data-source";

/** Routes for staff: every one needs a signed-in user; each checks its own permission. */
function adminRouter() {
  const router = express.Router();
  router.use(requireAuth);
  for (const routes of [adminDashboardRoutes, adminContentRoutes, adminCategoryRoutes, adminMediaRoutes, adminSettingsRoutes, adminInboxRoutes, adminUserRoutes, adminAuditRoutes, adminSearchRoutes, adminDonationRoutes, adminGiftRoutes, adminReportRoutes, adminSponsorshipRoutes, adminSponsorRoutes, adminSponsorshipAgreementRoutes, adminRecordRoutes, adminSettlementRoutes, adminLetterRoutes, adminNotificationRoutes]) {
    router.use(routes);
  }
  return router;
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  // Keep the raw bytes: payment webhooks are verified against them.
  app.use(express.json({ limit: "1mb", verify: (request, _response, buffer) => ((request as express.Request & { rawBody?: Buffer }).rawBody = buffer) }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" }));

  app.get("/health", async (_request, response) => {
    await dataSource.query("select 1");
    response.json({ status: "ok", database: "up and running..." });
  });
  app.use(localMediaRoutes);
  app.use("/api/v1", listPages);
  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1", publicContentRoutes, publicCategoryRoutes, publicSettingsRoutes, publicInboxRoutes, publicDonationRoutes, publicGiftRoutes, publicSponsorshipRoutes, sponsorAuthRoutes, sponsorPortalRoutes, sponsorProfileRoutes, sponsorNotificationRoutes);
  app.use("/api/v1/admin", adminRouter());
  app.use((_request, response) => {
    response.status(404).json({ error: "Not found" });
  });
  app.use(errorHandler);
  return app;
}
