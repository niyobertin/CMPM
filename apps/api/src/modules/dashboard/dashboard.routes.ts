import { can } from "@cmp/shared/permissions";
import { Router } from "express";
import { currentUser } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContactMessage, NewsletterSubscriber } from "../../entities";
import { countByType } from "../content/content.service";
import { sponsorMetrics } from "../sponsorship/admin-sponsors.service";

export const adminDashboardRoutes = Router();

/** Counts for the dashboard home and the header bell (inbox counts only for roles that can see the inbox). */
adminDashboardRoutes.get("/dashboard", async (request, response) => {
  const user = currentUser(request);
  const inbox = can(user.role, "inbox:read");
  const sponsorshipRead = can(user.role, "sponsorship:read");
  const [content, newMessages, subscribers, sponsorship] = await Promise.all([
    countByType(),
    inbox ? dataSource.getRepository(ContactMessage).countBy({ status: "new" }) : null,
    inbox ? dataSource.getRepository(NewsletterSubscriber).countBy({ active: true }) : null,
    sponsorshipRead ? sponsorMetrics() : null,
  ]);
  response.json({ content, newMessages, subscribers, sponsorship });
});
