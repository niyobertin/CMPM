import { EventEmitter } from "node:events";
import type { Response } from "express";

/**
 * In-process pub/sub for real-time bells. Each recipient has a channel (`staff:<userId>` or
 * `sponsor:<email>`); a connection only ever receives its own channel, so recipients are isolated.
 * One API instance (our Render setup) needs nothing more; with several instances, swap `publish` for
 * Postgres LISTEN/NOTIFY. Missed events are caught up from the database (see `catchUp`).
 */
const bus = new EventEmitter();
bus.setMaxListeners(0);

export const staffChannel = (userId: string) => `staff:${userId}`;
export const sponsorChannel = (email: string) => `sponsor:${email.toLowerCase()}`;

export type LiveNotification = { id: string; kind: string; category: string; severity: string; title: string; body: string; link: string; read: boolean; createdAt: string };

export function publish(channel: string, notification: LiveNotification): void {
  bus.emit(channel, notification);
}

export const listenerCount = (channel: string) => bus.listenerCount(channel);

/** Server-sent-event helpers: `id` is the creation time, so a reconnecting browser can ask for everything after it. */
function write(response: Response, notification: LiveNotification): void {
  response.write(`id: ${notification.createdAt}\nevent: notification\ndata: ${JSON.stringify(notification)}\n\n`);
}

const HEARTBEAT_MS = 25_000;

type StreamOptions = { channel: string; since: string | null; catchUp: (since: Date) => Promise<LiveNotification[]> };

/** Opens an SSE stream: first anything missed since `since`, then live events, with a keep-alive comment. */
export async function openStream(response: Response, { channel, since, catchUp }: StreamOptions): Promise<void> {
  response.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  response.flushHeaders();
  response.write("retry: 3000\n\n");

  const queue: LiveNotification[] = [];
  let caughtUp = false;
  const seen = new Set<string>();
  const send = (notification: LiveNotification) => {
    if (seen.has(notification.id)) return;
    seen.add(notification.id);
    write(response, notification);
  };
  const listener = (notification: LiveNotification) => (caughtUp ? send(notification) : queue.push(notification));
  bus.on(channel, listener);

  const beat = setInterval(() => response.write(": keep-alive\n\n"), HEARTBEAT_MS);
  const close = () => {
    clearInterval(beat);
    bus.off(channel, listener);
  };
  response.on("close", close);

  const sinceDate = since ? new Date(since) : null;
  if (sinceDate && !Number.isNaN(sinceDate.getTime())) {
    for (const missed of await catchUp(sinceDate).catch(() => [])) send(missed);
  }
  caughtUp = true;
  for (const pending of queue) send(pending);
}
