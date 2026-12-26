import "./setup";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createApp } from "../src/app";
import { hashPassword } from "../src/auth/password";
import { dataSource } from "../src/data-source";
import { User } from "../src/entities";

export const INTERNAL = { "x-internal-key": "test-internal-key" };
export const PASSWORD = "Correct-Horse-9";

let server: Server | undefined;
let base = "";

/** Starts the API on a free port against a clean, migrated test database. */
export async function startApi(): Promise<void> {
  if (!dataSource.isInitialized) await dataSource.initialize();
  await dataSource.dropDatabase();
  await dataSource.runMigrations();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
}

/** Base URL of the running test API, for requests that aren't JSON. */
export const apiBase = () => base;

export async function stopApi(): Promise<void> {
  await new Promise((resolve) => server?.close(resolve));
  await dataSource.destroy();
}

type Options = { method?: string; body?: unknown; token?: string; headers?: Record<string, string> };

/** JSON request to the test API; returns status and parsed body. */
export async function call(path: string, { method = "GET", body, token, headers = {} }: Options = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    // A fresh visitor address per call keeps the per-visitor rate limits out of unrelated tests.
    headers: { "Content-Type": "application/json", "X-Client-IP": `test-${Math.random()}`, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

/** POSTs a raw (possibly broken) JSON body, to test how the API handles bad input. */
export async function rawPost(path: string, body: string): Promise<{ status: number }> {
  const response = await fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...INTERNAL }, body });
  await response.text();
  return { status: response.status };
}

/** The six-digit code of the newest sign-in email for `email` (tests run without SMTP, so mail is saved to disk). */
export async function emailedCode(email: string): Promise<string> {
  const dir = path.resolve(process.cwd(), process.env.MAIL_PREVIEW_DIR!);
  const safe = email.replace(/[^a-z0-9@.]/gi, "_");
  const newest = (await readdir(dir)).filter((name) => name.endsWith(`-${safe}.eml`)).sort().at(-1);
  const code = newest && /Code: (\d{6})/.exec(await readFile(path.join(dir, newest), "utf8"))?.[1];
  if (!code) throw new Error(`No sign-in code was emailed to ${email}`);
  return code;
}

/** Both steps of staff sign-in. */
export async function signIn(email: string, password = PASSWORD) {
  const first = await call("/auth/login", { method: "POST", body: { email, password } });
  if (first.status !== 200) return first;
  return call("/auth/verify-otp", { method: "POST", body: { challenge: first.body.challenge, code: await emailedCode(email) } });
}

/** Creates a staff account directly in the database and signs it in. */
export async function staff(role: User["role"], email = `${role}@test.local`): Promise<string> {
  await dataSource.getRepository(User).insert({ email, name: `${role} user`, role, passwordHash: await hashPassword(PASSWORD) });
  return (await signIn(email)).body.token;
}

export const validDonation = {
  currency: "RWF",
  amount: "10000",
  frequency: "once",
  purpose: "general",
  method: "mtn_momo",
  donorType: "individual",
  name: "Test Donor",
  email: "donor@test.local",
  phone: "0781234567",
  locale: "rw",
};

/** Multipart request (file uploads) to the test API. */
export async function upload(path: string, form: FormData, token: string, method = "POST") {
  const response = await fetch(`${base}${path}`, { method, headers: { Authorization: `Bearer ${token}` }, body: form });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}
