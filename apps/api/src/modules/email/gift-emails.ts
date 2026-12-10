import { button, escape, layout } from "./templates";
import { config } from "../../config";

/** The steps a giver hears about. Staff notes are internal and never included. */
export type GiftEmailStep = "offered" | "approved" | "received" | "declined";

type GiftFacts = { reference: string; name: string; quantity: number; receivedQuantity: number; unit: string; description: string; delivery: string; locale: string };

type Copy = {
  hello: string;
  reference: string;
  donate: string;
  steps: Record<GiftEmailStep, { subject: string; body: (g: { items: string; received: string }) => string }>;
};

const copy: Record<string, Copy> = {
  en: {
    hello: "Dear",
    reference: "Reference",
    donate: "Visit our website",
    steps: {
      offered: { subject: "We received your gift offer", body: ({ items }) => `Thank you for offering <strong>${items}</strong>. Our team will look at it and contact you soon about the next step.` },
      approved: { subject: "We'd be glad to accept your gift", body: ({ items }) => `Good news: we can use <strong>${items}</strong>. We will contact you shortly to arrange the drop-off or pick-up.` },
      received: { subject: "Thank you: your gift has arrived", body: ({ received }) => `We have received <strong>${received}</strong>. Thank you for your generosity; we will share it with the families and schools who need it most.` },
      declined: { subject: "About your gift offer", body: ({ items }) => `Thank you for offering <strong>${items}</strong>. We are not able to accept it at the moment, but we are truly grateful that you thought of us.` },
    },
  },
  fr: {
    hello: "Cher/Chère",
    reference: "Référence",
    donate: "Visiter notre site",
    steps: {
      offered: { subject: "Nous avons reçu votre proposition de don", body: ({ items }) => `Merci d'avoir proposé <strong>${items}</strong>. Notre équipe va l'étudier et vous contactera bientôt pour la suite.` },
      approved: { subject: "Nous acceptons volontiers votre don", body: ({ items }) => `Bonne nouvelle : <strong>${items}</strong> nous sera très utile. Nous vous contacterons rapidement pour organiser la remise ou l'enlèvement.` },
      received: { subject: "Merci : votre don est arrivé", body: ({ received }) => `Nous avons bien reçu <strong>${received}</strong>. Merci pour votre générosité ; nous le partagerons avec les familles et les écoles qui en ont le plus besoin.` },
      declined: { subject: "Au sujet de votre proposition de don", body: ({ items }) => `Merci d'avoir proposé <strong>${items}</strong>. Nous ne pouvons pas l'accepter pour le moment, mais nous vous sommes sincèrement reconnaissants d'avoir pensé à nous.` },
    },
  },
  sw: {
    hello: "Mpendwa",
    reference: "Kumbukumbu",
    donate: "Tembelea tovuti yetu",
    steps: {
      offered: { subject: "Tumepokea ombi lako la zawadi", body: ({ items }) => `Asante kwa kutoa <strong>${items}</strong>. Timu yetu itaangalia na kuwasiliana nawe hivi karibuni kuhusu hatua inayofuata.` },
      approved: { subject: "Tunafurahi kupokea zawadi yako", body: ({ items }) => `Habari njema: tunaweza kutumia <strong>${items}</strong>. Tutawasiliana nawe hivi karibuni kupanga namna ya kuileta au kuichukua.` },
      received: { subject: "Asante: zawadi yako imefika", body: ({ received }) => `Tumepokea <strong>${received}</strong>. Asante kwa ukarimu wako; tutaigawa kwa familia na shule zinazohitaji zaidi.` },
      declined: { subject: "Kuhusu ombi lako la zawadi", body: ({ items }) => `Asante kwa kutoa <strong>${items}</strong>. Hatuwezi kuipokea kwa sasa, lakini tunashukuru sana kwa kutufikiria.` },
    },
  },
  rw: {
    hello: "Nshuti",
    reference: "Icyitegererezo",
    donate: "Sura urubuga rwacu",
    steps: {
      offered: { subject: "Twakiriye icyifuzo cyanyu cy'impano", body: ({ items }) => `Murakoze gutanga <strong>${items}</strong>. Itsinda ryacu rizabisuzuma kandi rizabavugisha vuba ku ntambwe ikurikira.` },
      approved: { subject: "Twishimiye kwakira impano yanyu", body: ({ items }) => `Inkuru nziza: <strong>${items}</strong> bizadufasha. Tuzabavugisha vuba kugira ngo tumenye uko bizazanwa cyangwa uko tuzabifata.` },
      received: { subject: "Murakoze: impano yanyu yageze", body: ({ received }) => `Twakiriye <strong>${received}</strong>. Murakoze ku bugwaneza bwanyu; tuzabisangiza imiryango n'amashuri bibikeneye kurusha abandi.` },
      declined: { subject: "Ku bijyanye n'icyifuzo cyanyu cy'impano", body: ({ items }) => `Murakoze gutanga <strong>${items}</strong>. Ntitubasha kubyakira ubu, ariko turabashimira cyane kuba mwaratwibutse.` },
    },
  },
};

/** One gift email in the giver's language: ready to queue as a finished message. */
export function giftEmail(step: GiftEmailStep, gift: GiftFacts): { subject: string; html: string; text: string } {
  const locale = gift.locale in copy ? gift.locale : "en";
  const c = copy[locale];
  const items = escape(`${gift.quantity} ${gift.unit} (${gift.description})`);
  const received = escape(`${gift.receivedQuantity} ${gift.unit}`);
  const message = c.steps[step];
  const body = message.body({ items, received });
  const site = `${config.siteUrl}/${locale}`;
  const html = layout(`<p>${c.hello} ${escape(gift.name)},</p><p>${body}</p>${step === "received" ? button(site, c.donate) : ""}<p style="color:#5b6b7f;font-size:14px">${c.reference}: ${gift.reference}</p>`);
  const text = `${c.hello} ${gift.name},\n\n${body.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")}\n\n${c.reference}: ${gift.reference}`;
  return { subject: message.subject, html, text };
}
