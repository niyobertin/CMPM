/** English labels for staff screens. */
export const methodLabels: Record<string, string> = { card: "Card / PayPal", mtn_momo: "MTN MoMo", airtel_money: "Airtel Money" };

/** Settlement providers: the payment methods plus PayPal for card payouts. */
export const providerLabels: Record<string, string> = { ...methodLabels, paypal: "PayPal (card)" };

export const purposeLabels: Record<string, string> = {
  general: "Where most needed",
  student: "Student sponsorship",
  project: "Specific project",
  emergency: "Emergency relief",
  campaign: "Campaign",
  sponsorship: "Sponsor a child",
};

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });
const dateOnly = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" });

export const longDate = (iso: string) => dateTime.format(new Date(iso));
export const shortDate = (iso: string) => dateOnly.format(new Date(iso));
