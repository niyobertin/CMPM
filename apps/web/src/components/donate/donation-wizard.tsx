"use client";

import { ArrowLeft, ArrowRight, Heart, Loader2 } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { donate } from "@/app/[lang]/(site)/donate/actions";
import type { DonorType, PaymentMethod } from "@cmp/shared/enums";
import { currencies, formatMoney, purposes, type Purpose } from "@cmp/shared/donations/config";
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
  campaigns: CampaignOption[];
  /** Set on a child's page: the gift goes to that child (purpose fixed to student sponsorship). */
  studentId?: string;
  /** Start values from the link that opened the donate modal (?purpose=, ?frequency=, ?campaign=); defaults to the page URL. */
  query?: URLSearchParams;
  /** Inside a modal: no card frame of its own. */
  bare?: boolean;
};

const fieldStep: Record<string, number> = { amount: 0, currency: 0, campaign: 0, purpose: 0, name: 1, email: 1, organization: 1, method: 2, phone: 2 };

function initialAmount(lang: string, search: URLSearchParams, forStudent: boolean): AmountState {
  const requested = forStudent ? "student" : search.get("purpose");
  const purpose = purposes.find((p) => p === requested) ?? "general";
  const monthly = search.get("frequency") === "monthly";
  const currency = !monthly && (forStudent || lang === "rw") ? "RWF" : "USD";
  return { currency, frequency: monthly ? "monthly" : "once", preset: currencies[currency].presets[1], custom: "", purpose: purpose as Purpose, campaign: search.get("campaign") ?? "" };
}

/** Three steps (amount, details, payment) in one form; the API does the real validation. */
export function DonationWizard({ t, methods, campaigns, studentId, query, bare = false }: WizardProps) {
  const { lang } = useParams<{ lang: string }>();
  const search = useSearchParams();
  const [amount, setAmount] = useState(() => initialAmount(lang, query ?? search, Boolean(studentId)));
  const [donorType, setDonorType] = useState<DonorType>("individual");
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [step, setStep] = useState(0);
  const [state, formAction, pending] = useActionState(donate, {});

  const value = amount.preset ?? Number(amount.custom);
  const limits = currencies[amount.currency];
  const amountValid = value >= limits.min && value <= limits.max && (amount.purpose !== "campaign" || Boolean(amount.campaign));
  const methodValid = method !== null && isMethodUsable(method, methods, amount.currency, amount.frequency);
  const format = (n: number, currency: keyof typeof currencies) => formatMoney(n * 10 ** currencies[currency].decimals, currency, intlLocales[isLocale(lang) ? lang : "en"]);
  const inline = useInlineValidation(
    {
      name: rules.minLength(2, t.errors.name),
      email: (value) => (!value && method !== "card" ? null : rules.email(t.errors.email)(value, new FormData())),
      organization: (value) => (donorType === "organization" && !value ? t.errors.organization : null),
      phone: (value, form) => (method && method !== "card" ? rules.rwandaPhone(t.errors.phone)(value, form) : null),
    },
    translateErrors(t, state.fields),
  );
  const errors = inline.errors;
  const stepFields = [[], ["name", "email", "organization"], ["phone"]];

  const updateAmount = (patch: Partial<AmountState>) =>
    setAmount((current) => {
      const next = { ...current, ...patch };
      if (current.currency !== next.currency) {
        next.custom = "";
        next.preset = null;
      }
      return next.currency === "RWF" ? { ...next, frequency: "once" } : next;
    });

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
      {studentId && <input type="hidden" name="studentId" value={studentId} />}
      <StepIndicator labels={[t.steps.amount, t.steps.details, t.steps.payment]} current={step} />
      <div hidden={step !== 0}>
        <AmountStep t={t} lockPurpose={Boolean(studentId)} state={amount} update={updateAmount} campaigns={campaigns} format={format} error={errors.amount ?? errors.campaign} />
      </div>
      <div hidden={step !== 1}>
        <DetailsStep t={t} donorType={donorType} setDonorType={setDonorType} errors={errors} />
      </div>
      <div hidden={step !== 2}>
        <PaymentStep t={t} enabled={methods} method={method} setMethod={setMethod} currency={amount.currency} frequency={amount.frequency} errors={{ ...state.fields, ...(errors.phone ? { phone: "phone" } : {}) }} />
      </div>
      {state.error && !state.fields && <p role="alert" className="mt-4 text-sm font-medium text-danger">{t.errors[state.error as keyof typeof t.errors] ?? t.errors.generic}</p>}
      <div className={cn(spacing.formActionsMargin, "flex items-center justify-between", spacing.formInlineGap)}>
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" aria-hidden /> {t.back}</Button>
        ) : <span />}
        {step < 2 ? (
          <Button type="submit" disabled={step === 0 && !amountValid}>{t.next} <ArrowRight className="size-4" aria-hidden /></Button>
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
