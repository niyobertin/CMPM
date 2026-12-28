import { countByStatus, pageOfQuery, wantsPage, withinDays } from "../../lib/paged-query";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ChildMessage, childMessageStatuses, Donor, Student } from "../../entities";
import { HttpError, isUuid, notFound, param, parse } from "../../lib/http";
import { notifySponsor } from "../notifications/sponsor";
import { markLinkRead } from "../notifications/staff";
import { deliveredEmail } from "./letters.service";

const letters = () => dataSource.getRepository(ChildMessage);

/** Staff: letters from sponsors to children. Opening one marks it read. */
export const adminLetterRoutes = Router();

function listQuery() {
  return letters().createQueryBuilder("l")
    .innerJoin(Student, "s", "s.id = l.student_id")
    .innerJoin(Donor, "d", "d.id = l.donor_id")
    .select(["l.id AS id", "l.subject AS subject", "l.body AS body", "l.status AS status", "l.locale AS locale", "l.created_at AS \"createdAt\"", "l.read_at AS \"readAt\"", "l.delivered_at AS \"deliveredAt\""])
    .addSelect(["s.id AS \"studentId\"", "s.full_name AS \"childName\"", "s.code AS \"childCode\"", "s.photo_url AS \"childPhoto\"", "s.school AS school", "s.class_name AS \"className\""])
    .addSelect(["COALESCE(d.organization, d.name) AS \"sponsorName\"", "d.email AS \"sponsorEmail\"", "d.phone AS \"sponsorPhone\""]);
}

adminLetterRoutes.get("/letters", requirePermission("sponsorship:read"), async (request, response) => {
  const status = childMessageStatuses.find((s) => s === request.query.status);
  if (wantsPage(request.query)) {
    const found = withinDays(listQuery(), request.query);
    const statusCounts = await countByStatus(found);
    if (status) found.andWhere("l.status = :status", { status });
    return void response.json({ ...(await pageOfQuery(found, request.query, true)), statusCounts });
  }
  const query = listQuery().orderBy("l.created_at", "DESC").limit(200);
  if (status) query.where("l.status = :status", { status });
  response.json(await query.getRawMany());
});

adminLetterRoutes.get("/letters/:id", requirePermission("sponsorship:read"), async (request, response) => {
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Letter not found.");
  const user = currentUser(request);
  await letters().update({ id, status: "new" }, { status: "read", readAt: new Date(), handledBy: user.id });
  await markLinkRead(user.id, `/admin/letters/${id}`);
  const letter = await listQuery().where("l.id = :id", { id }).getRawOne();
  if (!letter) throw notFound("Letter not found.");
  response.json(letter);
});

/** Marks a letter as handed to the child; the sponsor gets an email and sees it in their portal. */
adminLetterRoutes.patch("/letters/:id", requirePermission("sponsorship:write"), async (request, response) => {
  parse(z.object({ status: z.literal("delivered") }), request.body);
  const user = currentUser(request);
  const letter = await letters().findOneBy({ id: param(request, "id") });
  if (!letter) throw notFound("Letter not found.");
  if (letter.status === "delivered") throw new HttpError(409, "This letter is already marked delivered.");
  await letters().update(letter.id, { status: "delivered", deliveredAt: new Date(), handledBy: user.id, readAt: letter.readAt ?? new Date() });
  const [donor, student] = await Promise.all([dataSource.getRepository(Donor).findOneByOrFail({ id: letter.donorId }), dataSource.getRepository(Student).findOneByOrFail({ id: letter.studentId })]);
  if (donor.email) {
    await notifySponsor({ event: "sponsor.letter-delivered", email: donor.email, title: `${student.fullName} received your letter`, body: letter.subject, link: "/sponsor/my?tab=children", dedupeKey: `letter-delivered:${letter.id}`, mail: deliveredEmail(letter.locale, student.fullName) });
  }
  await markLinkRead(user.id, `/admin/letters/${letter.id}`);
  await audit({ userId: user.id, action: "update", entity: "child_message", entityId: letter.id, summary: `Marked a letter to ${student.fullName} delivered` });
  response.status(204).end();
});
