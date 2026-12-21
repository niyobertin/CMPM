import { config } from "../../config";
import { escape } from "../email/templates";
import { signReference } from "../donations/tokens";

type Mail = { subject: string; html: string; text: string; headers?: Record<string, string> };

/** Link in the footer of optional sponsor mail: opens the preference page, no sign-in needed. */
export function sponsorUnsubscribeUrl(email: string, category: string): string {
  const token = signReference(`unsub:${email.toLowerCase()}:${category}`);
  return `${config.publicUrl}/api/v1/notifications/unsubscribe?email=${encodeURIComponent(email)}&category=${encodeURIComponent(category)}&t=${token}`;
}

export function staffUnsubscribeUrl(): string {
  return `${config.siteUrl}/admin/notifications?tab=preferences`;
}

export function validUnsubscribe(email: string, category: string, token: string): boolean {
  return signReference(`unsub:${email.toLowerCase()}:${category}`) === token;
}

/** Adds the footer link and the List-Unsubscribe header to an optional email. */
export function addUnsubscribe(mail: Mail, url: string): Mail {
  const footer = `<p style="margin-top:24px;font-size:12px;color:#5b6b7f"><a href="${escape(url)}" style="color:#5b6b7f">Manage or turn off these emails</a></p>`;
  const html = mail.html.includes("</body>") ? mail.html.replace("</body>", `${footer}</body>`) : mail.html + footer;
  return { ...mail, html, text: `${mail.text}\n\nManage or turn off these emails: ${url}`, headers: { ...mail.headers, "List-Unsubscribe": `<${url}>` } };
}
