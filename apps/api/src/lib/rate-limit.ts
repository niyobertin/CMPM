import type { NextFunction, Request, Response } from "express";
import { config } from "../config";
import { HttpError } from "./http";

/**
 * Per-visitor limits for public forms (contact, newsletter, gifts, donations, sponsor sign-in), so a
 * script can't flood the inbox or start hundreds of mobile-money requests. In memory: right for the
 * single API instance we run; a second instance would need a shared store (e.g. Postgres or Redis).
 */
type Limit = { name: string; max: number; windowMinutes: number };

const hits = new Map<string, { count: number; resetAt: number }>();

/** The website forwards the visitor's address; it is trusted only alongside the internal key. */
function visitorKey(request: Request): string {
  const fromWebsite = config.internalKey && request.get("x-internal-key") === config.internalKey;
  return (fromWebsite && request.get("x-client-ip")) || request.ip || "unknown";
}

function forgetExpired(now: number): void {
  if (hits.size < 10_000) return;
  for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
}

export function rateLimit({ name, max, windowMinutes }: Limit) {
  return (request: Request, response: Response, next: NextFunction) => {
    const now = Date.now();
    forgetExpired(now);
    const key = `${name}:${visitorKey(request)}`;
    const entry = hits.get(key);
    const current = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + windowMinutes * 60_000 };
    current.count += 1;
    hits.set(key, current);
    if (current.count > max) {
      response.set("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
      throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
    }
    next();
  };
}

/** Clears all counters (tests). */
export function resetRateLimits(): void {
  hits.clear();
}
