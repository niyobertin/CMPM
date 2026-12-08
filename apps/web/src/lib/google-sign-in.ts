import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "cmp_google_oauth";

type Pending = { state: string; verifier: string; locale: string };

/** Starts a Google sign-in: random state (CSRF) and PKCE verifier, kept in a short-lived httpOnly cookie. */
export async function beginGoogleSignIn(locale: string): Promise<{ state: string; challenge: string }> {
  const pending: Pending = { state: randomBytes(24).toString("base64url"), verifier: randomBytes(48).toString("base64url"), locale };
  (await cookies()).set(COOKIE, JSON.stringify(pending), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/sponsor/google", maxAge: 600 });
  return { state: pending.state, challenge: createHash("sha256").update(pending.verifier).digest("base64url") };
}

/** Reads (and clears) the pending sign-in; null when missing or the state doesn't match. */
export async function finishGoogleSignIn(state: string | null): Promise<Pending | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  jar.delete({ name: COOKIE, path: "/api/sponsor/google" });
  try {
    const pending = JSON.parse(raw ?? "") as Pending;
    return state && pending.state === state ? pending : null;
  } catch {
    return null;
  }
}
