import { usdCentsOf } from "@cmp/shared/donations/config";
import type { Donation } from "../../entities";

/** Everything written on the receipt image, already translated and formatted. */
export type ReceiptContent = {
  title: string;
  rows: Array<[label: string, value: string]>;
  total: [label: string, value: string];
  notes: string[];
  test: boolean;
};

type Copy = {
  intl: string;
  title: string;
  labels: { number: string; date: string; donor: string; purpose: string; frequency: string; method: string; reference: string; status: string; amount: string };
  purposes: Record<string, string>;
  frequencies: Record<string, string>;
  card: string;
  received: string;
  notes: string[];
};

const copy: Record<string, Copy> = {
  en: {
    intl: "en-GB",
    title: "DONATION RECEIPT",
    labels: { number: "Receipt no.", date: "Date", donor: "Donor", purpose: "Purpose", frequency: "Frequency", method: "Payment method", reference: "Reference", status: "Status", amount: "Amount received" },
    purposes: { general: "Where most needed", student: "Sponsor a student", project: "A specific project", emergency: "Emergency relief", campaign: "A campaign" },
    frequencies: { once: "One time", monthly: "Monthly" },
    card: "Card",
    received: "Payment received",
    notes: ["No goods or services were provided in exchange for this gift.", "Thank you for your donation."],
  },
  fr: {
    intl: "fr-FR",
    title: "REÇU DE DON",
    labels: { number: "Reçu n°", date: "Date", donor: "Donateur", purpose: "Affectation", frequency: "Fréquence", method: "Moyen de paiement", reference: "Référence", status: "Statut", amount: "Montant reçu" },
    purposes: { general: "Là où c'est le plus utile", student: "Parrainer un élève", project: "Un projet précis", emergency: "Aide d'urgence", campaign: "Une campagne" },
    frequencies: { once: "Une fois", monthly: "Chaque mois" },
    card: "Carte",
    received: "Paiement reçu",
    notes: ["Aucun bien ni service n'a été fourni en échange de ce don.", "Merci pour votre don."],
  },
  sw: {
    intl: "sw-KE",
    title: "RISITI YA MCHANGO",
    labels: { number: "Risiti Na.", date: "Tarehe", donor: "Mtoaji", purpose: "Lengo", frequency: "Mzunguko", method: "Njia ya malipo", reference: "Kumbukumbu", status: "Hali", amount: "Kiasi kilichopokelewa" },
    purposes: { general: "Penye uhitaji zaidi", student: "Dhamini mwanafunzi", project: "Mradi maalum", emergency: "Msaada wa dharura", campaign: "Kampeni" },
    frequencies: { once: "Mara moja", monthly: "Kila mwezi" },
    card: "Kadi",
    received: "Malipo yamepokelewa",
    notes: ["Hakuna bidhaa wala huduma iliyotolewa kwa malipo ya mchango huu.", "Asante kwa mchango wako."],
  },
  rw: {
    intl: "en-RW",
    title: "INYEMEZABWISHYU Y'INKUNGA",
    labels: { number: "Inyemezabwishyu No.", date: "Itariki", donor: "Uwatanze", purpose: "Icyo igenewe", frequency: "Inshuro", method: "Uburyo bwo kwishyura", reference: "Icyitegererezo", status: "Uko bihagaze", amount: "Amafaranga yakiriwe" },
    purposes: { general: "Aho ikenewe cyane", student: "Gufasha umunyeshuri", project: "Umushinga runaka", emergency: "Ubutabazi bwihuse", campaign: "Ubukangurambaga" },
    frequencies: { once: "Rimwe", monthly: "Buri kwezi" },
    card: "Ikarita",
    received: "Ubwishyu bwakiriwe",
    notes: ["Nta bicuruzwa cyangwa serivisi byatanzwe mu kwishyura iyi nkunga.", "Murakoze ku nkunga yanyu."],
  },
};

const methodNames: Record<string, string> = { mtn_momo: "MTN Mobile Money", airtel_money: "Airtel Money" };

function money(amountMinor: number, currency: string, intl: string): string {
  const usd = usdCentsOf(amountMinor, currency) / 100;
  return `USD ${usd.toLocaleString(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** The receipt of one confirmed donation, in the donor's language. */
export function receiptContent(donation: Donation): ReceiptContent {
  const c = copy[donation.locale] ?? copy.en;
  const date = new Intl.DateTimeFormat(c.intl, { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Kigali" });
  return {
    title: c.title,
    rows: [
      [c.labels.number, `R-${String(donation.receiptNumber).padStart(6, "0")}`],
      [c.labels.date, date.format(donation.confirmedAt ?? donation.createdAt)],
      [c.labels.donor, donation.donor?.organization || donation.donor?.name || "—"],
      [c.labels.purpose, c.purposes[donation.purpose] ?? donation.purpose],
      [c.labels.frequency, c.frequencies[donation.frequency] ?? donation.frequency],
      [c.labels.method, methodNames[donation.method] ?? c.card],
      [c.labels.reference, donation.reference],
      [c.labels.status, c.received],
    ],
    total: [c.labels.amount, money(donation.amountMinor, donation.currency, c.intl)],
    notes: c.notes,
    test: donation.isTest,
  };
}
