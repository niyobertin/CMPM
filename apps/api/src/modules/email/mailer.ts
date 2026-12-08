import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";

export type Email = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };
export type SendResult = { ok: true } | { ok: false; error: string };

const from = () => process.env.MAIL_FROM || "Comfort My People Ministries <no-reply@comfortmypeopleglobal.com>";
const previewDir = () => path.resolve(process.cwd(), process.env.MAIL_PREVIEW_DIR || ".mail");

let transporter: Transporter | null = null;

/**
 * Where email goes:
 * - SMTP_URL set (e.g. smtps://user:pass@smtp.provider.com:465) → real delivery.
 * - Development without SMTP → saved as .eml files in MAIL_PREVIEW_DIR (open them in any mail app).
 * - Production without SMTP → not configured; nothing is sent.
 */
export function emailMode(): "smtp" | "preview" | "off" {
  if (process.env.SMTP_URL) return "smtp";
  return process.env.NODE_ENV === "production" ? "off" : "preview";
}

async function saveForPreview(message: Email): Promise<void> {
  const preview = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const info = await preview.sendMail({ from: from(), ...message });
  await mkdir(previewDir(), { recursive: true });
  const safeTo = message.to.replace(/[^a-z0-9@.]/gi, "_");
  await writeFile(path.join(previewDir(), `${Date.now()}-${safeTo}.eml`), info.message as Buffer);
}

export async function sendEmail(message: Email): Promise<SendResult> {
  const mode = emailMode();
  try {
    if (mode === "off") return { ok: false, error: "Email is not configured (SMTP_URL)." };
    if (mode === "preview") {
      await saveForPreview(message);
      return { ok: true };
    }
    transporter ??= nodemailer.createTransport(process.env.SMTP_URL!);
    await transporter.sendMail({ from: from(), ...message });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}
