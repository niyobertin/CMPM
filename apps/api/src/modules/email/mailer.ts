import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

export type Attachment = { filename: string; content: Buffer; contentType: string };
export type Email = { to: string; subject: string; html: string; text: string; headers?: Record<string, string>; replyTo?: string; attachments?: Attachment[] };
export type SendResult = { ok: true } | { ok: false; error: string };

const from = () => process.env.MAIL_FROM || "Comfort My People International <no-reply@comfortmypeopleglobal.com>";
const previewDir = () => path.resolve(process.cwd(), process.env.MAIL_PREVIEW_DIR || ".mail");

let transporter: Transporter | null = null;

/**
 * SMTP settings, either as one SMTP_URL (smtps://user:pass@host:465) or as separate
 * SMTP_HOST, SMTP_PORT, SMTP_SECURE (true for port 465), SMTP_USER and SMTP_PASS.
 */
export function smtpSettings(): string | SMTPTransport.Options | null {
  const env = process.env;
  if (env.SMTP_URL) return env.SMTP_URL;
  if (!env.SMTP_HOST) return null;
  const port = Number(env.SMTP_PORT) || 587;
  return {
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === "true" : port === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? "" } : undefined,
  };
}

/**
 * Where email goes:
 * - SMTP configured (see smtpSettings) → real delivery.
 * - Development without SMTP → saved as .eml files in MAIL_PREVIEW_DIR (open them in any mail app).
 * - Production without SMTP → not configured; nothing is sent.
 */
export function emailMode(): "smtp" | "preview" | "off" {
  if (smtpSettings()) return "smtp";
  return process.env.NODE_ENV === "production" ? "off" : "preview";
}

function smtpTransport(): Transporter {
  transporter ??= nodemailer.createTransport(smtpSettings() as SMTPTransport.Options);
  return transporter;
}

/** Logs in to the SMTP server without sending anything: checks the settings work. */
export async function verifySmtp(): Promise<SendResult> {
  if (!smtpSettings()) return { ok: false, error: "SMTP is not configured." };
  try {
    await smtpTransport().verify();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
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
    if (mode === "off") return { ok: false, error: "Email is not configured (SMTP_HOST or SMTP_URL)." };
    if (mode === "preview") {
      await saveForPreview(message);
      return { ok: true };
    }
    await smtpTransport().sendMail({ from: from(), ...message });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}
