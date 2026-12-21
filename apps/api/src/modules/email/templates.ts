import { formatUsd } from "@cmp/shared/donations/config";
import { config } from "../../config";

export const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Simple, mobile-friendly email layout (inline styles: many mail apps ignore <style>). */
export function layout(body: string, footer = ""): string {
  return `<!doctype html><html><body style="margin:0;background:#f6f4ef;font-family:Arial,Helvetica,sans-serif;color:#0b2340">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#1f6b2b;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:bold">Comfort My People International</td></tr>
<tr><td style="padding:24px;font-size:16px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:16px 24px;background:#f6f4ef;font-size:12px;color:#5b6b7f">Comfort My People Global · US 501(c)(3) · EIN 83-1544513${footer ? `<br>${footer}` : ""}</td></tr>
</table></td></tr></table></body></html>`;
}

export function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${href}" style="background:#c94f0a;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;display:inline-block">${escape(label)}</a></p>`;
}

type AlertEmail = { staffName: string; headline: string; details: Array<[label: string, value: string]>; url: string; cta: string };

/** The one email every staff alert uses: a headline, the key facts as a table, and a button to the dashboard page. */
export function staffAlertEmail(e: AlertEmail): { subject: string; html: string; text: string } {
  const rows = e.details.filter(([, value]) => value).map(([label, value]) => `<tr><td style="padding:6px 12px 6px 0;color:#5b6b7f;font-size:14px;vertical-align:top;white-space:nowrap">${escape(label)}</td><td style="padding:6px 0;font-size:15px">${escape(value).replace(/\n/g, "<br>")}</td></tr>`).join("");
  const html = layout(`<p>Hello ${escape(e.staffName)},</p><p style="font-size:17px"><strong>${escape(e.headline)}</strong></p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0;padding:8px 16px;background:#f6f4ef;border-radius:8px">${rows}</table>${button(e.url, e.cta)}`, "You receive this because you are an active member of the CMP staff.");
  const text = `Hello ${e.staffName},\n\n${e.headline}\n\n${e.details.filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`).join("\n")}\n\n${e.cta}: ${e.url}`;
  return { subject: e.headline, html, text };
}

type ReceiptPayload = { reference: string; amountMinor: number; currency: string; locale: string; name: string; token: string };

const receiptCopy: Record<string, { subject: string; hello: string; body: (amount: string) => string; cta: string; reference: string }> = {
  en: { subject: "Thank you for your gift", hello: "Dear", body: (a) => `Your gift of <strong>${a}</strong> has been received. It helps families in Rwanda move from surviving to thriving.`, cta: "View your receipt", reference: "Reference" },
  fr: { subject: "Merci pour votre don", hello: "Cher/Chère", body: (a) => `Votre don de <strong>${a}</strong> a bien été reçu. Il aide des familles au Rwanda à passer de la survie à l'épanouissement.`, cta: "Voir votre reçu", reference: "Référence" },
  sw: { subject: "Asante kwa mchango wako", hello: "Mpendwa", body: (a) => `Mchango wako wa <strong>${a}</strong> umepokelewa. Unasaidia familia nchini Rwanda kustawi.`, cta: "Angalia risiti yako", reference: "Kumbukumbu" },
  rw: { subject: "Murakoze ku nkunga yanyu", hello: "Nshuti", body: (a) => `Inkunga yanyu ya <strong>${a}</strong> yakiriwe. Ifasha imiryango mu Rwanda gutera imbere.`, cta: "Reba inyemezabwishyu", reference: "Icyitegererezo" },
};

/** Donation receipt email in the donor's language, with a link to the printable receipt. */
export function receiptEmail(payload: ReceiptPayload): { subject: string; html: string; text: string } {
  const copy = receiptCopy[payload.locale] ?? receiptCopy.en;
  const locale = payload.locale in receiptCopy ? payload.locale : "en";
  const amount = formatUsd(payload.amountMinor, payload.currency);
  const link = `${config.siteUrl}/${locale}/donate/receipt/${payload.reference}?t=${payload.token}`;
  const html = layout(`<p>${copy.hello} ${escape(payload.name)},</p><p>${copy.body(escape(amount))}</p>${button(link, copy.cta)}<p style="color:#5b6b7f;font-size:14px">${copy.reference}: ${payload.reference}</p>`);
  const text = `${copy.hello} ${payload.name},\n\n${copy.body(amount).replace(/<[^>]+>/g, "")}\n\n${copy.cta}: ${link}\n${copy.reference}: ${payload.reference}`;
  return { subject: copy.subject, html, text };
}
