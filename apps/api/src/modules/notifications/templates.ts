import { locales, type Locale } from "@cmp/shared/locales";
import { dataSource } from "../../data-source";
import { NotificationTemplate } from "../../entities";
import { button, escape, layout } from "../email/templates";
import type { ReadyEmail } from "./staff";

/** Editable sponsor emails. Staff change the wording; the layout, link button and variables stay fixed. */
export const templateKeys = ["sponsor.payment-received", "sponsor.payment-failed", "sponsor.renewal-upcoming", "sponsor.payment-reminder"] as const;
export type TemplateKey = (typeof templateKeys)[number];

/** The only placeholders a template may use. Anything else is removed, so a template can never leak other data. */
export const templateVariables = ["name", "amount", "reference", "date"] as const;
type Variables = Partial<Record<(typeof templateVariables)[number] | "link", string>>;

type Copy = { subject: string; body: string };

const defaults: Record<TemplateKey, Record<Locale, Copy>> = {
  "sponsor.payment-received": {
    en: { subject: "Your sponsorship payment was received", body: "Dear {{name}},\n\nThank you. We received your payment of {{amount}} (ref {{reference}}). Your support keeps changing a child's life." },
    fr: { subject: "Votre paiement de parrainage a bien été reçu", body: "Cher/Chère {{name}},\n\nMerci. Nous avons bien reçu votre paiement de {{amount}} (réf. {{reference}}). Votre soutien change la vie d'un enfant." },
    sw: { subject: "Malipo yako ya udhamini yamepokelewa", body: "Mpendwa {{name}},\n\nAsante. Tumepokea malipo yako ya {{amount}} (kumb. {{reference}}). Msaada wako unabadilisha maisha ya mtoto." },
    rw: { subject: "Kwishyura inkunga yo kurera umwana byakiriwe", body: "Nshuti {{name}},\n\nMurakoze. Twakiriye {{amount}} mwishyuye (ref {{reference}}). Inkunga yanyu ihindura ubuzima bw'umwana." },
  },
  "sponsor.payment-failed": {
    en: { subject: "We could not process your sponsorship payment", body: "Dear {{name}},\n\nYour payment of {{amount}} (ref {{reference}}) did not go through. This can happen when a card expires or funds are short. Your sponsorship stays active, and we will try again. You can also update your payment details." },
    fr: { subject: "Nous n'avons pas pu traiter votre paiement de parrainage", body: "Cher/Chère {{name}},\n\nVotre paiement de {{amount}} (réf. {{reference}}) n'a pas abouti. Cela peut arriver si une carte est expirée ou si les fonds sont insuffisants. Votre parrainage reste actif et nous réessaierons. Vous pouvez aussi mettre à jour votre moyen de paiement." },
    sw: { subject: "Hatukuweza kushughulikia malipo yako ya udhamini", body: "Mpendwa {{name}},\n\nMalipo yako ya {{amount}} (kumb. {{reference}}) hayakukamilika. Hii inaweza kutokea kadi ikiisha muda au fedha zikiwa pungufu. Udhamini wako unaendelea na tutajaribu tena. Unaweza pia kusasisha njia yako ya malipo." },
    rw: { subject: "Ntitwashoboye kwakira ubwishyu bw'inkunga yanyu", body: "Nshuti {{name}},\n\nUbwishyu bwa {{amount}} (ref {{reference}}) ntibwashobotse. Bishobora guterwa na karita yarangiye cyangwa amafaranga adahagije. Inkunga yanyu irakomeje kandi tuzongera kugerageza. Mushobora no guhindura uburyo bwo kwishyura." },
  },
  "sponsor.renewal-upcoming": {
    en: { subject: "Your sponsorship renews soon", body: "Dear {{name}},\n\nA reminder that your monthly sponsorship of {{amount}} will be charged on {{date}}. Thank you for standing with a child." },
    fr: { subject: "Votre parrainage sera bientôt renouvelé", body: "Cher/Chère {{name}},\n\nRappel : votre parrainage mensuel de {{amount}} sera prélevé le {{date}}. Merci de soutenir un enfant." },
    sw: { subject: "Udhamini wako unafanywa upya hivi karibuni", body: "Mpendwa {{name}},\n\nKumbusho: udhamini wako wa kila mwezi wa {{amount}} utatozwa tarehe {{date}}. Asante kwa kusimama na mtoto." },
    rw: { subject: "Inkunga yanyu iri hafi kongera kwishyurwa", body: "Nshuti {{name}},\n\nIkiratiro: inkunga yanyu ya buri kwezi ya {{amount}} izakurwaho ku wa {{date}}. Murakoze gushyigikira umwana." },
  },
  "sponsor.payment-reminder": {
    en: { subject: "A reminder about your sponsorship", body: "Dear {{name}},\n\nYour sponsorship payment of {{amount}} (ref {{reference}}) was due on {{date}} and we have not received it yet. When you are able to, please send it so the support can continue. If you have already paid, thank you, and please ignore this message." },
    fr: { subject: "Rappel concernant votre parrainage", body: "Cher/Chère {{name}},\n\nVotre paiement de parrainage de {{amount}} (réf. {{reference}}) était attendu le {{date}} et nous ne l'avons pas encore reçu. Dès que possible, merci de l'envoyer pour que le soutien continue. Si vous avez déjà payé, merci, et veuillez ignorer ce message." },
    sw: { subject: "Kikumbusho kuhusu udhamini wako", body: "Mpendwa {{name}},\n\nMalipo yako ya udhamini ya {{amount}} (kumb. {{reference}}) yalitakiwa tarehe {{date}} na bado hatujayapokea. Ukiweza, tafadhali yatume ili msaada uendelee. Ikiwa umeshalipa, asante, na tafadhali puuza ujumbe huu." },
    rw: { subject: "Ikiratiro ku nkunga yanyu", body: "Nshuti {{name}},\n\nUbwishyu bw'inkunga yanyu bwa {{amount}} (ref {{reference}}) bwagombaga gutangwa ku wa {{date}} kandi ntiturabubona. Nimubishobora, mubwohereze kugira ngo inkunga ikomeze. Niba mwarishyuye, murakoze, mwirengagize ubu butumwa." },
  },
};

/** Short SMS (no names of children or families). English and Kinyarwanda first, French and Swahili too. */
export const smsDefaults: Record<"sponsor.payment-received" | "sponsor.payment-failed", Record<Locale, string>> = {
  "sponsor.payment-received": {
    en: "CMP: Thank you! We received your payment of {{amount}}. Ref {{reference}}.",
    fr: "CMP : Merci ! Paiement de {{amount}} reçu. Réf {{reference}}.",
    sw: "CMP: Asante! Tumepokea malipo ya {{amount}}. Kumb {{reference}}.",
    rw: "CMP: Murakoze! Twakiriye {{amount}}. Ref {{reference}}.",
  },
  "sponsor.payment-failed": {
    en: "CMP: Your payment of {{amount}} could not be processed. Your sponsorship stays active; please check your payment method.",
    fr: "CMP : Votre paiement de {{amount}} a échoué. Votre parrainage reste actif ; vérifiez votre moyen de paiement.",
    sw: "CMP: Malipo yako ya {{amount}} hayakukamilika. Udhamini unaendelea; tafadhali angalia njia ya malipo.",
    rw: "CMP: Ubwishyu bwa {{amount}} ntibwashobotse. Inkunga irakomeje; mugenzure uburyo bwo kwishyura.",
  },
};

const cta: Record<Locale, string> = { en: "Open your account", fr: "Ouvrir votre compte", sw: "Fungua akaunti yako", rw: "Fungura konti yawe" };

const asLocale = (value: string): Locale => ((locales as readonly string[]).includes(value) ? (value as Locale) : "en");

/** Replaces {{name}}-style placeholders from the allowed list; unknown placeholders vanish. */
export function fillTemplate(text: string, variables: Variables, escapeValues: boolean): string {
  return text.replace(/\{\{\s*([a-z]+)\s*\}\}/gi, (_match, name: string) => {
    if (!(templateVariables as readonly string[]).includes(name)) return "";
    const value = variables[name as keyof Variables] ?? "";
    return escapeValues ? escape(value) : value;
  });
}

export const isTemplateKey = (value: string): value is TemplateKey => (templateKeys as readonly string[]).includes(value);

/** The wording in use: the saved edit if any, else the built-in text. */
export async function templateCopy(key: TemplateKey, locale: string): Promise<Copy & { custom: boolean }> {
  const lang = asLocale(locale);
  const saved = await dataSource.getRepository(NotificationTemplate).findOneBy({ key, locale: lang });
  return saved ? { subject: saved.subject, body: saved.body, custom: true } : { ...defaults[key][lang], custom: false };
}

export function builtInCopy(key: TemplateKey, locale: string): Copy {
  return defaults[key][asLocale(locale)];
}

export async function renderEmail(key: TemplateKey, locale: string, variables: Variables): Promise<ReadyEmail> {
  const lang = asLocale(locale);
  const copy = await templateCopy(key, lang);
  const paragraphs = fillTemplate(copy.body, variables, true).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  const html = layout(paragraphs + (variables.link ? button(variables.link, cta[lang]) : ""));
  const text = fillTemplate(copy.body, variables, false) + (variables.link ? `\n\n${cta[lang]}: ${variables.link}` : "");
  return { subject: fillTemplate(copy.subject, variables, false), html, text };
}

export function renderSms(key: keyof typeof smsDefaults, locale: string, variables: Variables): string {
  return fillTemplate(smsDefaults[key][asLocale(locale)], variables, false);
}

export const sampleVariables: Variables = { name: "Alex Sample", amount: "$30.00", reference: "CMP-000000-SAMPLE", date: "1 January 2027", link: "https://example.org/sponsor/my" };
