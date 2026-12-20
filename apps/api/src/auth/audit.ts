import { dataSource } from "../data-source";
import { AuditLog } from "../entities";

type AuditEvent = {
  userId: string | null;
  action: "create" | "update" | "delete" | "publish" | "unpublish" | "login" | "login_failed" | "logout" | "upload" | "export" | "import" | "confirm" | "reverse" | "invite" | "link";
  entity: string;
  entityId?: string;
  summary: string;
};

/** Records a sensitive action (CMPM-20). Never put passwords, tokens or card data in the summary. */
export async function audit(event: AuditEvent): Promise<void> {
  await dataSource.getRepository(AuditLog).insert({ ...event, entityId: event.entityId ?? null });
}
