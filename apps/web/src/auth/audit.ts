import "server-only";
import { getDb } from "@/db/client";
import { auditLogs } from "@/db/schema";

type AuditEvent = {
  userId: string | null;
  action: "create" | "update" | "delete" | "publish" | "unpublish" | "login" | "login_failed" | "logout" | "upload" | "export";
  entity: string;
  entityId?: string;
  summary: string;
};

/** Records a sensitive action (CMPM-20). Never pass passwords or tokens in the summary. */
export async function audit(event: AuditEvent): Promise<void> {
  await getDb().insert(auditLogs).values({ ...event, entityId: event.entityId ?? null });
}
