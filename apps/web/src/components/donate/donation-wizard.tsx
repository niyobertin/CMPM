"use client";

import { ArrowLeft, ArrowRight, Heart, Loader2 } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { startTransition, useActionState, useState, useSyncExternalStore, type FormEvent } from "react";
import { donate } from "@/app/[region]/[lang]/(site)/donate/actions";
import type { DonorType, PaymentMethod } from "@cmp/shared/enums";
import { currencies, formatMoney, purposes, type Currency, type Purpose } from "@cmp/shared/donations/config";
import { getMomoCountry, type MomoCountryStatus, type MomoMethod } from "@cmp/shared/donations/countries";
import { isRegion } from "@cmp/shared/region";
import { RWF_PER_USD } from "@cmp/shared/sponsorship";
import { detectMomoCountry } from "@/lib/detect-country";
import { intlLocales, isLocale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { CampaignOption } from "@/content/donations";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/fill";
import { spacing } from "@/lib/spacing";
import { Button } from "@/components/ui/button";
import { FormExtras } from "@/components/forms/form-extras";
import { rules, useInlineValidation } from "@/components/forms/inline-validation";
import { AmountStep, type AmountState } from "./amount-step";
import { DetailsStep } from "./details-step";
import { isMethodUsable, PaymentStep } from "./payment-step";
import { StepIndicator } from "./step-indicator";

type WizardProps = {
  t: Dictionary["donation"];
  methods: PaymentMethod[];
  /** Which mobile money networks work in which country right now (from the API). */
  countries?: MomoCountryStatus[];
  campaigns: CampaignOption[];
  /** Set on a child's page: the gift goes to that child (purpose fixed to student sponsorship). */
  studentId?: string;
  /** A child's monthly amount in USD cents: the gift is fixed to it and the amount step is skipped. */
  fixedAmountUsd?: number;
  /** Start values from the link that opened the donate modal (?purpose=, ?frequency=, ?campaign=); defaults to the page URL. */
  query?: URLSearchParams;
  /** Inside a modal: no card frame of its own. */
  bare?: boolean;
};

const fieldStep: Record<string, number> = { amount: 0, currency: 0, campaign: 0, purpose: 0, name: 1, email: 1, organization: 1, method: 2, phone: 2, country: 2 };

function initialAmount(search: URLSearchParams, forStudent: boolean, fixedAmountUsd?: number, localCurrency = false): AmountState {
  if (fixedAmountUsd && fixedAmountUsd > 0) {
    return { currency: "USD", frequency: "once", preset: null, custom: String(fixedAmountUsd / 100), purpose: "student", campaign: "" };
  }
  const requested = forStudent ? "student" : search.get("purpose");
  const purpose = purposes.find((p) => p === requested) ?? "general";
  const monthly = search.get("frequency") === "monthly";
  // Gifts are quoted in USD; visitors in Rwanda may give in RWF, which the API converts to USD at the published rate.
  const base = { currency: "USD" as const, frequency: monthly ? ("monthly" as const) : ("once" as const), purpose: purpose as Purpose, campaign: search.get("campaign") ?? "" };
  const retried = retriedGift(search);
  if (retried === null && localCurrency) return { ...base, currency: "RWF", preset: currencies.RWF.presets[1], custom: "" };
  if (retried === null) return { ...base, preset: currencies.USD.presets[1], custom: "" };
  const isPreset = (currencies[retried.currency].presets as readonly number[]).includes(retried.amount);
  return { ...base, currency: retried.currency, preset: isPreset ? retried.amount : null, custom: isPreset ? "" : String(retried.amount) };
}

/** The amount and currency carried by a "Try again" link (USD when it names none), or null when the link has none (or a bad one). */
function retriedGift(search: URLSearchParams): { amount: number; currency: Currency } | null {
  const requested = search.get("currency");
  const currency: Currency = requested === "RWF" ? "RWF" : "USD";
  const value = Number(search.get("amount"));
  const { min, max } = currencies[currency];
  return Number.isFinite(value) && value >= min && value <= max ? { amount: value, currency } : null;
}

/** A "Try again" link carries the earlier gift's method; anything else is ignored. */
function retriedMethod(search: URLSearchParams): PaymentMethod | null {
  const value = search.get("method");
  return value === "card" || value === "mtn_momo" || value === "airtel_money" ? value : null;
}

/** A retried gift keeps its method; with no mobile money on offer the card is already chosen. */
function initialMethod(search: URLSearchParams, mobileMoney: boolean): PaymentMethod | null {
  const retried = retriedMethod(search);
  if (!mobileMoney) return "card";
  return retried;
}

const noopSubscribe = () => () => {};

/** The mobile money networks usable in a country. Without data from the API only Rwanda's already-enabled networks are offered. */
function networksIn(country: string, countries: MomoCountryStatus[], enabled: PaymentMethod[]): MomoMethod[] {
  const known = countries.find((item) => item.code === country);
  if (known) return known.methods;
  return country === "RW" ? enabled.filter((method): method is MomoMethod => method !== "card") : [];
}

/** Local currency units per US dollar for a country, when known (Rwanda falls back to the published rate). */
function rateFor(country: string, countries: MomoCountryStatus[]): number | null {
  return countries.find((item) => item.code === country)?.rate ?? (country === "RW" ? RWF_PER_USD : null);
}

/** Steps in one form (amount, details, payment); a child's fixed gift starts at details. */
export function DonationWizard({ t, methods, countries = [], campaigns, studentId, fixedAmountUsd, query, bare = false }: WizardProps) {
  const { lang, region } = useParams<{ lang: string; region: string }>();
  // Mobile money (MTN, Airtel) is offered to visitors in Rwanda; everyone else pays by card.
  const mobileMoney = isRegion(region) && region === "rwanda";
  const search = useSearchParams();
  const fixed = Boolean(fixedAmountUsd && fixedAmountUsd > 0);
  const params = query ?? search;
  // A retried gift already has its amount: start at the donor details.
  const firstStep = fixed || retriedGift(params) !== null ? 1 : 0;
  const [amount, setAmount] = useState(() => initialAmount(query ?? search, Boolean(studentId), fixedAmountUsd, mobileMoney));
  const [donorType, setDonorType] = useState<DonorType>("individual");
  const [method, setMethod] = useState<PaymentMethod | null>(() => initialMethod(params, mobileMoney));
  const [step, setStep] = useState(firstStep);
  // Starts on the country detected from the visitor's connection / browser (Rwanda on the server render); the donor can change it.
  const detected = useSyncExternalStore(noopSubscribe, detectMomoCountry, () => "RW");
  const [chosenCountry, setCountry] = useState<string | null>(null);
  const country = chosenCountry ?? (mobileMoney ? "RW" : detected);
  const momoMethods = mobileMoney ? networksIn(country, countries, methods) : [];
  const [state, formAction, pending] = useActionState(donate, {});

  const value = amount.preset ?? Number(amount.custom);
  const limits = currencies[amount.currency];
  const amountValid = value >= limits.min && value <= limits.max && (amount.purpose !== "campaign" || Boolean(amount.campaign));
  const methodValid = method !== null && isMethodUsable(method, methods, amount.currency, amount.frequency, momoMethods);
  const intlLocale = intlLocales[isLocale(lang) ? lang : "en"];
  const format = (n: number, currency: keyof typeof currencies) => formatMoney(n * 10 ** currencies[currency].decimals, currency, intlLocale);
  /** What the donor's phone will show when mobile money charges the USD gift in the country's currency. */
  const market = getMomoCountry(country);
  const rate = rateFor(country, countries);
  const momoNote = method && method !== "card" && amount.currency === "USD" && value > 0 && market && rate
    ? fill(t.convertedToRwf, { amount: new Intl.NumberFormat(intlLocale, { style: "currency", currency: market.currency, maximumFractionDigits: 0 }).format(Math.round(value * rate)) })
    : null;
  const inline = useInlineValidation(
    {
      name: rules.minLength(2, t.errors.name),
      email: (value) => (!value && method !== "card" ? null : rules.email(t.errors.email)(value, new FormData())),
      organization: (value) => (donorType === "organization" && !value ? t.errors.organization : null),
      phone: (value, form) => (method && method !== "card" ? rules.momoPhone(t.errors.phone)(value, form) : null),
    },
    translateErrors(t, state.fields),
  );
  const errors = inline.errors;
  const stepFields = [[], ["name", "email", "organization"], ["phone"]];

  const updateAmount = (patch: Partial<AmountState>) => {
    setAmount((current) => ({ ...current, ...patch }));
  };

  /** Every method takes the USD gift; mobile money charges the converted RWF amount. */
  const chooseMethod = (next: PaymentMethod) => setMethod(next);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inline.validateFields(event.currentTarget, stepFields[step])) return;
    if (step < 2) return setStep(step + 1);
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  // When the API rejects a field, go back to the step that holds it (React's "adjust state on change" pattern).
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.fields) setStep(Math.min(step, ...Object.keys(state.fields).map((field) => fieldStep[field] ?? 2)));
  }

  return (
    <form
      onSubmit={submit}
      {...inline.formProps}
      className={cn("relative", !bare && "rounded-3xl border border-ink-100 bg-white shadow-card", !bare && spacing.formPadding)}
    >
      <FormExtras />
      <input type="hidden" name="amount" value={Number.isFinite(value) ? value : ""} />
      <input type="hidden" name="currency" value={amount.currency} />
      {studentId && <input type="hidden" name="studentId" value={studentId} />}
      {fixed && (
        <>
          <input type="hidden" name="frequency" value="once" />
          <input type="hidden" name="purpose" value="student" />
        </>
      )}
      <StepIndicator labels={fixed ? [t.steps.details, t.steps.payment] : [t.steps.amount, t.steps.details, t.steps.payment]} current={step - firstStep} />
      {!fixed && (
        <div hidden={step !== 0}>
          <AmountStep t={t} lockPurpose={Boolean(studentId)} state={amount} update={updateAmount} campaigns={campaigns} format={format} currencyChoice={mobileMoney && !studentId} error={errors.amount ?? errors.campaign} />
        </div>
      )}
      <div hidden={step !== 1}>
        <DetailsStep t={t} donorType={donorType} setDonorType={setDonorType} errors={errors} />
      </div>
      <div hidden={step !== 2}>
        <PaymentStep t={t} enabled={methods} method={method} setMethod={chooseMethod} currency={amount.currency} frequency={amount.frequency} momoNote={momoNote} mobileMoney={mobileMoney} country={country} setCountry={setCountry} momoMethods={momoMethods} errors={{ ...state.fields, ...(errors.phone ? { phone: "phone" } : {}) }} />
      </div>
      {state.error && !state.fields && <p role="alert" className="mt-4 text-sm font-medium text-danger">{t.errors[state.error as keyof typeof t.errors] ?? t.errors.generic}</p>}
      <div className={cn(spacing.formActionsMargin, "flex items-center justify-between", spacing.formInlineGap)}>
        {step > firstStep ? (
          <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" aria-hidden /> {t.back}</Button>
        ) : <span />}
        {step < 2 ? (
          <Button type="submit" disabled={!fixed && step === 0 && !amountValid}>{t.next} <ArrowRight className="size-4" aria-hidden /></Button>
        ) : (
          <Button type="submit" variant="donate" size="lg" disabled={!methodValid || pending}>
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Heart className="size-5" aria-hidden />}
            {pending ? t.submitting : fill(t.submit, { amount: format(value, amount.currency) })}
          </Button>
        )}
      </div>
    </form>
  );
}

/** API field errors → donor-friendly text in their language. */
function translateErrors(t: Dictionary["donation"], fields: Record<string, string> | undefined): Record<string, string> {
  if (!fields) return {};
  return Object.fromEntries(Object.entries(fields).map(([field, message]) => [field, t.errors[message as keyof typeof t.errors] ?? t.errors[field as keyof typeof t.errors] ?? t.errors.generic]));
}
