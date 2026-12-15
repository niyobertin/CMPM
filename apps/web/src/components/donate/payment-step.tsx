import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import type { Frequency, PaymentMethod } from "@cmp/shared/enums";
import { methodCapabilities, type Currency } from "@cmp/shared/donations/config";
import { getMomoCountry, type MomoMethod } from "@cmp/shared/donations/countries";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { fill } from "@/lib/fill";
import { Choice } from "./choice";
import { MomoPhone } from "./momo-phone";

type PaymentStepProps = {
  t: Dictionary["donation"];
  enabled: PaymentMethod[];
  method: PaymentMethod | null;
  setMethod: (method: PaymentMethod) => void;
  currency: Currency;
  frequency: Frequency;
  /** What the donor's phone shows when mobile money charges the USD gift in the local currency. */
  momoNote: string | null;
  /** Mobile money is offered (visitors in Rwanda); otherwise only the card is shown. */
  mobileMoney: boolean;
  /** Country of the mobile money number, and the networks that work there right now. */
  country: string;
  setCountry: (code: string) => void;
  momoMethods: MomoMethod[];
  errors: Record<string, string>;
};

/** Each method is shown by its logo (no wording); the name stays as the image's alt text. */
const logos: Record<PaymentMethod, { src: string; width: number; height: number }> = {
  mtn_momo: { src: "/images/payments/mtn-momo.webp", width: 270, height: 192 },
  airtel_money: { src: "/images/payments/airtel-money.webp", width: 257, height: 192 },
  card: { src: "/images/payments/visa-mastercard.webp", width: 183, height: 192 },
};

/** Cards work everywhere; mobile money only on networks that are switched on in the chosen country. */
export function isMethodUsable(method: PaymentMethod, enabled: PaymentMethod[], currency: Currency, frequency: Frequency, momoMethods: MomoMethod[]): boolean {
  const capability = methodCapabilities[method];
  const available = method === "card" ? enabled.includes(method) : momoMethods.includes(method);
  return available && capability.currencies.includes(currency) && capability.frequencies.includes(frequency);
}

/** Shown under the country when the chosen network doesn't work there. */
function blockedNotice(t: PaymentStepProps["t"], method: PaymentMethod, country: string): string {
  const market = getMomoCountry(country);
  return market?.providers.includes(method as MomoMethod) ? fill(t.momoNotHere, { country: market.name }) : t.errors.countryMethod;
}

/** Why a method can't be picked: not offered in this country at all, or not switched on yet. */
function unavailableHint(t: PaymentStepProps["t"], method: PaymentMethod, country: string, frequency: Frequency): string {
  const capability = methodCapabilities[method];
  if (!capability.frequencies.includes(frequency)) return t.unavailable;
  if (method !== "card" && !getMomoCountry(country)?.providers.includes(method)) return t.errors.countryMethod;
  return t.errors.unavailable;
}

export function PaymentStep({ t, enabled, method, setMethod, currency, frequency, momoNote, mobileMoney, country, setCountry, momoMethods, errors }: PaymentStepProps) {
  const needsPhone = method ? methodCapabilities[method].needsPhone : false;
  const blocked = method !== null && method !== "card" && !momoMethods.includes(method);
  // Every method takes the USD gift; mobile money charges the converted local amount.
  const renderOption = (option: PaymentMethod) => {
    const selectable = isMethodUsable(option, enabled, currency, frequency, momoMethods);
    const logo = logos[option];
    return (
      <Choice key={option} name="method" value={option} checked={method === option} disabled={!selectable} onChange={() => setMethod(option)}
        title={!selectable ? unavailableHint(t, option, country, frequency) : t.methods[option]} className={cn("max-w-64 min-w-28 flex-1 items-center bg-white px-3 py-4", !selectable && "opacity-70")}>
        <Image src={logo.src} alt={t.methods[option]} width={logo.width} height={logo.height} className="h-14 w-auto object-contain sm:h-16" />
      </Choice>
    );
  };
  const offered: PaymentMethod[] = mobileMoney ? ["mtn_momo", "airtel_money", "card"] : ["card"];
  return (
    <div className={spacing.formSectionSpace}>
      <fieldset>
        <legend className={cn(spacing.formFieldMargin, "text-sm font-semibold text-ink-800")}>{t.method}</legend>
        <div className={cn("flex flex-wrap", spacing.formGroupGap)}>{offered.map(renderOption)}</div>
        {momoNote && <p className="mt-3 rounded-lg bg-ink-50 p-3 text-sm text-ink-700">{momoNote}</p>}
        {errors.method && <p role="alert" className="mt-1 text-sm font-medium text-danger">{t.errors[errors.method as keyof typeof t.errors] ?? t.errors.method}</p>}
      </fieldset>
      {needsPhone && <MomoPhone t={t} country={country} setCountry={setCountry} error={errors.phone} notice={blocked ? blockedNotice(t, method, country) : undefined} />}
      {frequency === "monthly" && <p className="text-sm text-ink-600">{t.monthlyNote}</p>}
      <p className="flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-sm text-ink-700">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden /> {t.secureNote}
      </p>
    </div>
  );
}
