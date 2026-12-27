import { IDLE_MINUTES } from "@cmp/shared/session";

/** A session last used before this moment has gone idle. */
export const idleSince = (): Date => new Date(Date.now() - IDLE_MINUTES * 60_000);

/** Whether "last used" is old enough to write again (at most once a minute). */
export const needsTouch = (lastSeenAt: Date): boolean => Date.now() - lastSeenAt.getTime() > 60_000;
