import { roleLabels } from "@cmp/shared/permissions";
import { config } from "../../config";
import type { User } from "../../entities";
import { sendEmail, type SendResult } from "./mailer";
import { button, escape, layout } from "./templates";

type Person = Pick<User, "email" | "name" | "role">;

/**
 * These two are sent at once, never through the outbox: a password or a reset link must not be
 * stored in the database.
 */
export function sendStaffInvitation(user: Person, password: string): Promise<SendResult> {
  const url = `${config.siteUrl}/admin/login`;
  const intro = `An account was created for you on the Comfort My People staff dashboard (${roleLabels[user.role]}).`;
  const advice = "After you sign in you can change this password or keep it. Please don't forward this email.";
  return sendEmail({
    to: user.email,
    subject: "You're invited to the CMP staff dashboard",
    html: layout(`<p>Hello ${escape(user.name)},</p><p>${escape(intro)}</p><p>Email: <strong>${escape(user.email)}</strong><br>Password: <strong style="font-family:monospace;font-size:18px">${escape(password)}</strong></p>${button(url, "Sign in")}<p style="color:#5b6b7f;font-size:14px">${escape(advice)}</p>`),
    text: `Hello ${user.name},\n\n${intro}\n\nEmail: ${user.email}\nPassword: ${password}\n\nSign in: ${url}\n\n${advice}`,
  });
}

export function sendStaffResetLink(user: Person, token: string, minutes: number): Promise<SendResult> {
  const url = `${config.siteUrl}/admin/reset-password?token=${token}`;
  const intro = `Someone asked to reset the password of your staff account. If it was you, use this link within ${minutes} minutes. If not, ignore this email: your password stays the same.`;
  return sendEmail({
    to: user.email,
    subject: "Choose a new CMP staff password",
    html: layout(`<p>Hello ${escape(user.name)},</p><p>${escape(intro)}</p>${button(url, "Choose a new password")}`),
    text: `Hello ${user.name},\n\n${intro}\n\n${url}`,
  });
}
