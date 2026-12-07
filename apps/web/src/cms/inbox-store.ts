import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { auditLogs, contactMessages, newsletterSubscribers, users, type MessageStatus } from "@/db/schema";

export type ContactMessage = typeof contactMessages.$inferSelect;
export type Subscriber = typeof newsletterSubscribers.$inferSelect;

// ---------- Contact messages ----------

export async function listMessages(status?: MessageStatus): Promise<ContactMessage[]> {
  const query = getDb().select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200);
  return status ? query.where(eq(contactMessages.status, status)) : query;
}

export async function setMessageStatus(id: string, status: MessageStatus): Promise<void> {
  await getDb().update(contactMessages).set({ status }).where(eq(contactMessages.id, id));
}

export async function deleteMessage(id: string): Promise<void> {
  await getDb().delete(contactMessages).where(eq(contactMessages.id, id));
}

export async function countNewMessages(): Promise<number> {
  const [{ total }] = await getDb().select({ total: count() }).from(contactMessages).where(eq(contactMessages.status, "new"));
  return total;
}

// ---------- Newsletter ----------

export async function listSubscribers(): Promise<Subscriber[]> {
  return getDb().select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
}

export async function countActiveSubscribers(): Promise<number> {
  const [{ total }] = await getDb().select({ total: count() }).from(newsletterSubscribers).where(eq(newsletterSubscribers.active, true));
  return total;
}

export async function setSubscriberActive(id: string, active: boolean): Promise<void> {
  await getDb().update(newsletterSubscribers).set({ active }).where(eq(newsletterSubscribers.id, id));
}

export async function deleteSubscriber(id: string): Promise<void> {
  await getDb().delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, id));
}

// ---------- Audit log ----------

export async function listAudit(limit = 100) {
  return getDb()
    .select({ id: auditLogs.id, action: auditLogs.action, entity: auditLogs.entity, summary: auditLogs.summary, createdAt: auditLogs.createdAt, userName: users.name })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.userId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}
