import type { NextFunction, Request, Response } from "express";
import { can, type Permission } from "@cmp/shared/permissions";
import { config } from "../config";
import { HttpError } from "../lib/http";
import { userForToken, type StaffUser } from "./sessions";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: StaffUser;
      token?: string;
    }
  }
}

function bearerToken(request: Request): string | null {
  const header = request.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

/** Rejects requests without a valid staff session. */
export async function requireAuth(request: Request, _response: Response, next: NextFunction) {
  const token = bearerToken(request);
  const user = token ? await userForToken(token) : null;
  if (!user) throw new HttpError(401, "Please sign in.");
  request.user = user;
  request.token = token!;
  next();
}

/** Use after `requireAuth`: rejects users whose role lacks `permission`. */
export function requirePermission(permission: Permission) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!request.user || !can(request.user.role, permission)) throw new HttpError(403, "Your role doesn't allow this.");
    next();
  };
}

/** The signed-in user (routes behind `requireAuth` only). */
export function currentUser(request: Request): StaffUser {
  if (!request.user) throw new HttpError(401, "Please sign in.");
  return request.user;
}

/**
 * Server-to-server key from the web app. When INTERNAL_API_KEY is set, write endpoints
 * that the public website calls (contact, newsletter, donations) require it.
 */
export function requireInternalKey(request: Request, _response: Response, next: NextFunction) {
  if (config.internalKey && request.get("x-internal-key") !== config.internalKey) throw new HttpError(403, "Forbidden");
  next();
}
