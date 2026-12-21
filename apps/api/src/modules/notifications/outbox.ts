import { dataSource } from "../../data-source";
import { Notification, Setting } from "../../entities";

/** Give up after this many failed sends: the message becomes a dead letter that staff can retry. */
export const MAX_ATTEMPTS = 6;
/** A message held by a worker longer than this means the worker died; it is put back in the queue. */
export const LOCK_TTL_MINUTES = 10;
const BATCH = 25;

/** Wait before retry number `attempts` (1, 2, …): 1, 2, 4, 8, 16 minutes … capped at 6 hours. */
export function backoffMs(attempts: number): number {
  return Math.min(2 ** Math.max(attempts - 1, 0) * 60_000, 6 * 3_600_000);
}

export function nextAttemptAfterFailure(attempts: number, now = new Date()): Date | null {
  return attempts >= MAX_ATTEMPTS ? null : new Date(now.getTime() + backoffMs(attempts));
}

/** TypeORM returns `[rows, count]` for UPDATE … RETURNING on Postgres, and plain rows for SELECT. */
function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) && Array.isArray(result[0]) ? result[0] : result) as T[];
}

/** Puts messages abandoned mid-send (crash, restart) back in the queue. Returns how many. */
export async function recoverAbandoned(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - LOCK_TTL_MINUTES * 60_000);
  const result = await dataSource.query(`UPDATE notifications SET status = 'queued', locked_at = NULL WHERE status = 'sending' AND locked_at < $1 RETURNING id`, [cutoff]);
  return rowsOf(result).length;
}

/**
 * Claims due messages for this worker in one statement (FOR UPDATE SKIP LOCKED), so two workers or two
 * API instances never send the same message. Claimed rows are marked `sending`.
 */
export async function claimDue(limit = BATCH, now = new Date()): Promise<Notification[]> {
  const result = await dataSource.query(
    `UPDATE notifications SET status = 'sending', locked_at = $1
     WHERE id IN (
       SELECT id FROM notifications
       WHERE status = 'queued' AND (next_attempt_at IS NULL OR next_attempt_at <= $1)
       ORDER BY created_at ASC LIMIT $2 FOR UPDATE SKIP LOCKED)
     RETURNING id`,
    [now, limit],
  );
  const claimed = rowsOf<{ id: string }>(result);
  if (claimed.length === 0) return [];
  return dataSource.getRepository(Notification).createQueryBuilder("n").where("n.id IN (:...ids)", { ids: claimed.map((r) => r.id) }).orderBy("n.createdAt", "ASC").getMany();
}

export async function markSent(id: string, attempts: number): Promise<void> {
  await dataSource.getRepository(Notification).update(id, { status: "sent", sentAt: new Date(), attempts, lockedAt: null, nextAttemptAt: null, lastError: null });
}

export async function markFailed(id: string, attempts: number, error: string, now = new Date()): Promise<"retry" | "dead"> {
  const next = nextAttemptAfterFailure(attempts, now);
  await dataSource.getRepository(Notification).update(id, { status: next ? "queued" : "dead", attempts, lastError: error.slice(0, 500), lockedAt: null, nextAttemptAt: next });
  return next ? "retry" : "dead";
}

/** The channel is not set up (no SMS provider, no SMTP): wait without using up an attempt. */
export async function defer(id: string, reason: string, minutes = 10): Promise<void> {
  await dataSource.getRepository(Notification).update(id, { status: "queued", lockedAt: null, lastError: reason, nextAttemptAt: new Date(Date.now() + minutes * 60_000) });
}

/** Staff action: retry a dead or failed message now, with a fresh set of attempts. */
export async function retryNow(id: string): Promise<boolean> {
  const result = await dataSource.getRepository(Notification).update({ id, status: "dead" }, { status: "queued", attempts: 0, nextAttemptAt: null, lockedAt: null, lastError: null });
  return (result.affected ?? 0) > 0;
}

const HEARTBEAT_KEY = "worker.outbox";

export async function recordHeartbeat(processed: number): Promise<void> {
  await dataSource.getRepository(Setting).save({ key: HEARTBEAT_KEY, value: { at: new Date().toISOString(), processed } });
}

export async function lastHeartbeat(): Promise<Date | null> {
  const row = await dataSource.getRepository(Setting).findOneBy({ key: HEARTBEAT_KEY });
  const at = row?.value?.at;
  return typeof at === "string" ? new Date(at) : null;
}

export type OutboxHealth = {
  queued: number;
  dueNow: number;
  oldestDueMinutes: number | null;
  sending: number;
  dead: number;
  failed24h: number;
  sent24h: number;
  lastHeartbeat: string | null;
};

export async function outboxHealth(now = new Date()): Promise<OutboxHealth> {
  const [row] = (await dataSource.query(
    `SELECT
       count(*) FILTER (WHERE status = 'queued')::int AS queued,
       count(*) FILTER (WHERE status = 'queued' AND (next_attempt_at IS NULL OR next_attempt_at <= $1))::int AS "dueNow",
       min(created_at) FILTER (WHERE status = 'queued' AND (next_attempt_at IS NULL OR next_attempt_at <= $1)) AS oldest,
       count(*) FILTER (WHERE status = 'sending')::int AS sending,
       count(*) FILTER (WHERE status = 'dead')::int AS dead,
       count(*) FILTER (WHERE status IN ('dead','failed') AND created_at > $1::timestamptz - interval '24 hours')::int AS "failed24h",
       count(*) FILTER (WHERE status = 'sent' AND sent_at > $1::timestamptz - interval '24 hours')::int AS "sent24h"
     FROM notifications`,
    [now],
  )) as Array<Record<string, unknown>>;
  const oldest = row.oldest ? Math.round((now.getTime() - new Date(row.oldest as string).getTime()) / 60_000) : null;
  const beat = await lastHeartbeat();
  return {
    queued: Number(row.queued), dueNow: Number(row.dueNow), oldestDueMinutes: oldest, sending: Number(row.sending),
    dead: Number(row.dead), failed24h: Number(row.failed24h), sent24h: Number(row.sent24h), lastHeartbeat: beat?.toISOString() ?? null,
  };
}
