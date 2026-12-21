import { z } from "zod";
import { dataSource } from "../../data-source";
import { ContactMessage, ContactReply, Notification, User } from "../../entities";
import { In } from "typeorm";
import { HttpError, isUuid, notFound } from "../../lib/http";
import { escape, layout } from "../email/templates";
import { emailMode } from "../email/mailer";

export const contactReplySchema = z.object({
  subject: z.string().trim().min(3, "Write a subject.").max(200),
  body: z.string().trim().min(5, "Write your answer.").max(5000),
});

export type ContactReplyInput = z.infer<typeof contactReplySchema>;

/** Where a reply stands for the administrator: waiting, delivered, or could not be delivered (with the reason). */
export type DeliveryStatus = "queued" | "sent" | "failed";

export type ReplyView = { id: string; subject: string; body: string; recipient: string; sentBy: string | null; createdAt: Date; delivery: DeliveryStatus; attempts: number; error: string | null };

const replies = () => dataSource.getRepository(ContactReply);

export function replyEmail(message: ContactMessage, input: ContactReplyInput, admin: Pick<User, "name" | "email">) {
  const paragraphs = input.body.split(/\n{2,}/).map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`).join("");
  const quoted = `<blockquote style="margin:20px 0 0;padding:8px 14px;border-left:3px solid #d9d4c7;color:#5b6b7f;font-size:14px">${escape(message.message.slice(0, 1500)).replace(/\n/g, "<br>")}</blockquote>`;
  const html = layout(`<p>Dear ${escape(message.name)},</p>${paragraphs}<p>Kind regards,<br>${escape(admin.name)}<br>Comfort My People International</p><p style="font-size:13px;color:#5b6b7f;margin-top:24px">You wrote:</p>${quoted}`);
  const text = `Dear ${message.name},\n\n${input.body}\n\nKind regards,\n${admin.name}\nComfort My People International\n\n---\nYou wrote:\n${message.message}`;
  return { subject: input.subject, html, text, replyTo: admin.email };
}

function statusOf(row: Notification | undefined): DeliveryStatus {
  if (row?.status === "sent") return "sent";
  return row?.status === "dead" || row?.status === "failed" ? "failed" : "queued";
}

async function view(rows: ContactReply[]): Promise<ReplyView[]> {
  const outbox = rows.length ? await dataSource.getRepository(Notification).findBy({ id: In(rows.map((r) => r.notificationId).filter((id): id is string => Boolean(id))) }) : [];
  const senders = rows.length ? await dataSource.getRepository(User).findBy({ id: In(rows.map((r) => r.userId).filter((id): id is string => Boolean(id))) }) : [];
  return rows.map((row) => {
    const mail = outbox.find((n) => n.id === row.notificationId);
    return { id: row.id, subject: row.subject, body: row.body, recipient: row.recipient, sentBy: senders.find((u) => u.id === row.userId)?.name ?? null, createdAt: row.createdAt, delivery: statusOf(mail), attempts: mail?.attempts ?? 0, error: mail?.status === "sent" ? null : (mail?.lastError ?? null) };
  });
}

export async function listReplies(messageId: string): Promise<ReplyView[]> {
  if (!isUuid(messageId)) throw notFound();
  return view(await replies().find({ where: { messageId }, order: { createdAt: "DESC" } }));
}

/** Records the reply and queues the email in the outbox: the sender retries it with backoff until it is delivered. */
export async function replyToMessage(messageId: string, input: ContactReplyInput, admin: Pick<User, "id" | "name" | "email">): Promise<ReplyView> {
  if (!isUuid(messageId)) throw notFound();
  if (emailMode() === "off") throw new HttpError(400, "Email is not configured yet (SMTP_URL), so replies cannot be sent.");
  const message = await dataSource.getRepository(ContactMessage).findOneBy({ id: messageId });
  if (!message) throw notFound();
  const saved = await dataSource.transaction(async (manager) => {
    const reply = await manager.getRepository(ContactReply).save({ messageId, userId: admin.id, subject: input.subject, body: input.body, recipient: message.email });
    const queued = await manager.getRepository(Notification).save({ channel: "email", kind: "contact-reply", category: "message", dedupeKey: `contact-reply:${reply.id}`, recipient: message.email, payload: replyEmail(message, input, admin) });
    await manager.getRepository(ContactReply).update(reply.id, { notificationId: queued.id });
    if (message.status === "new") await manager.getRepository(ContactMessage).update(message.id, { status: "read" });
    return { ...reply, notificationId: queued.id };
  });
  return (await view([saved]))[0];
}
