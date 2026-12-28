"use server";

import { redirect } from "next/navigation";
import { clearSession, getSessionUser, saveSession } from "@/auth/session";
import { api, ApiError } from "@/lib/api";
import { failure, type ActionState } from "../action-state";

type LoginResponse = { challenge: string };
type Session = { token: string; expiresAt: string; user: { passwordTemporary: boolean } };
/** `challenge` set = the password was right and a code was emailed. */
export type LoginState = ActionState & { challenge?: string };

const apiFailure = (error: unknown): ActionState => {
  if (error instanceof ApiError) return failure(error.fields?.code ?? error.message);
  throw error;
};

/** Step 1 checks the password; step 2 exchanges the emailed code for a session kept in an httpOnly cookie. */
export async function signIn(state: LoginState, form: FormData): Promise<LoginState> {
  const intent = String(form.get("intent") ?? "password");
  if (intent === "restart") return {};
  const { challenge } = state;
  if (challenge && intent === "resend") return { ...(await resend(challenge)), challenge };
  if (challenge) return { ...(await verify(challenge, String(form.get("code") ?? "").trim())), challenge };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return failure("Email or password is incorrect.");
  try {
    return { challenge: (await api<LoginResponse>("/auth/login", { method: "POST", body: { email, password } })).challenge };
  } catch (error) {
    return apiFailure(error);
  }
}

async function resend(challenge: string): Promise<ActionState> {
  try {
    await api("/auth/resend-otp", { method: "POST", body: { challenge } });
    return { ok: true, message: "We sent a new code." };
  } catch (error) {
    return apiFailure(error);
  }
}

async function verify(challenge: string, code: string): Promise<ActionState> {
  let next = "/admin";
  try {
    const session = await api<Session>("/auth/verify-otp", { method: "POST", body: { challenge, code } });
    await saveSession(session.token, session.expiresAt);
    // A password someone else chose: offer to change it before carrying on.
    if (session.user.passwordTemporary) next = "/admin/welcome";
  } catch (error) {
    return apiFailure(error);
  }
  redirect(next);
}

export async function signOut(): Promise<void> {
  await clearSession();
  redirect("/admin/login");
}

export async function idleSignOut(): Promise<void> {
  await clearSession();
  redirect("/admin/login?idle=1");
}

/** Keeps the session open while the person is active on a page that sends nothing. */
export async function keepSessionAlive(): Promise<void> {
  if (!(await getSessionUser())) redirect("/admin/login?idle=1");
}
