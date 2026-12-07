import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

function secret(): string {
  const value = process.env.DONATION_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("DONATION_SECRET must be set in production.");
  return "local-development-only";
}

/** Short signature that lets a donor open their own status page and receipt, and nobody else's. */
export function signReference(reference: string): string {
  return createHmac("sha256", secret()).update(reference).digest("base64url").slice(0, 22);
}

export function verifyReference(reference: string, token: string | undefined): boolean {
  if (!token) return false;
  const expected = Buffer.from(signReference(reference));
  const actual = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to avoid misreading

/** e.g. "CMP-261208-7KQ4X" (prefix, Kigali date, random part). */
export function newReference(prefix: "CMP" | "GIFT"): string {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali", year: "2-digit", month: "2-digit", day: "2-digit" })
    .format(new Date())
    .replace(/-/g, "");
  const random = Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${prefix}-${date}-${random}`;
}
