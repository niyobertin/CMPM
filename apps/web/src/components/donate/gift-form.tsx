"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { giftCategories, giftDeliveries } from "@cmp/shared/donations/gift-validation";
import { offerGift } from "@/app/[region]/[lang]/(site)/donate/gift-action";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { Button } from "@/components/ui/button";
import { FormExtras } from "@/components/forms/form-extras";
import { inputStyles } from "@/components/forms/field";
import { FieldError } from "@/components/forms/field-error";
import { rules, useInlineValidation } from "@/components/forms/inline-validation";
import { Select } from "@/components/ui/select";

type GiftFormProps = {
  t: Dictionary["gift"];
  labels: Dictionary["donation"];
  /** Inside a modal: no card frame of its own. */
  bare?: boolean;
};

/** In-kind gift offer (CMPM-10). Keeps what was typed if the API rejects a field. */
export function GiftForm({ t, labels, bare = false }: GiftFormProps) {
  const [state, formAction, pending] = useActionState(offerGift, { status: "idle" });
  const confirmation = useRef<HTMLParagraphElement>(null);
  // The form is replaced by the confirmation: bring it into view so the donor sees it worked.
  useEffect(() => {
    if (state.status === "success") confirmation.current?.focus({ preventScroll: false });
  }, [state.status]);
  const e = t.fieldErrors;
  const { errors, formProps, validateAll } = useInlineValidation(
    {
      category: rules.required(e.category),
      description: rules.minLength(3, e.description),
      quantity: rules.number(1, 1_000_000, e.quantity),
      unit: rules.required(e.unit),
      name: rules.minLength(2, labels.errors.name),
      email: (value, form) => (value ? rules.email(labels.errors.email)(value, form) : String(form.get("phone") ?? "").trim() ? null : e.contact),
    },
    state.fields ? Object.fromEntries(Object.keys(state.fields).map((field) => [field, t.error])) : undefined,
  );
  const aria = (field: string) => ({ "aria-invalid": errors[field] ? true : undefined, "aria-describedby": errors[field] ? `${field}-error` : undefined });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state.status === "success") {
    return (
      <p ref={confirmation} tabIndex={-1} role="status" className="flex items-start gap-3 rounded-2xl outline-none bg-white p-6 text-lg font-medium text-brand-800 shadow-card">
        <CheckCircle2 className="mt-1 size-6 shrink-0 text-brand-600" aria-hidden /> {fill(t.success, { reference: state.reference ?? "" })}
      </p>
    );
  }

  return (
    <form
      onSubmit={submit}
      {...formProps}
      className={cn(
        "relative grid sm:grid-cols-2",
        spacing.formGroupGap,
        !bare && "rounded-3xl bg-white shadow-card",
        !bare && spacing.formPadding,
      )}
    >
      <FormExtras />
      <Field label={t.category}>
        <Select tone="site" name="category" defaultValue="" placeholder={t.categoryPlaceholder} invalid={Boolean(errors.category)} aria-label={t.category} options={giftCategories.map((category) => ({ value: category, label: t.categories[category] }))} />
      </Field>
      <Field label={t.delivery}>
        <Select tone="site" name="delivery" defaultValue="drop_off" aria-label={t.delivery} options={giftDeliveries.map((delivery) => ({ value: delivery, label: t.deliveries[delivery] }))} />
      </Field>
      <Field label={t.description} wide>
        <textarea name="description" rows={3} required {...aria("description")} className={inputStyles} />
        <FieldError name="description" message={errors.description} />
      </Field>
      <Field label={t.quantity}>
        <input name="quantity" type="number" min={1} inputMode="numeric" required {...aria("quantity")} className={inputStyles} />
        <FieldError name="quantity" message={errors.quantity} />
      </Field>
      <Field label={t.unit}>
        <input name="unit" placeholder={t.unitHint} required {...aria("unit")} className={inputStyles} />
        <FieldError name="unit" message={errors.unit} />
      </Field>
      <Field label={t.estimatedValue}>
        <input name="estimatedValue" type="number" min={0} inputMode="numeric" className={inputStyles} />
      </Field>
      <Field label={t.intendedFor}>
        <input name="intendedFor" className={inputStyles} />
      </Field>
      <Field label={labels.name}>
        <input name="name" autoComplete="name" required {...aria("name")} className={inputStyles} />
        <FieldError name="name" message={errors.name} />
      </Field>
      <Field label={labels.organizationName}>
        <input name="organization" autoComplete="organization" className={inputStyles} />
      </Field>
      <Field label={labels.email}>
        <input name="email" type="email" autoComplete="email" {...aria("email")} className={inputStyles} />
        <FieldError name="email" message={errors.email} />
      </Field>
      <Field label={labels.phone}>
        <input name="phone" type="tel" autoComplete="tel" className={inputStyles} />
      </Field>
      {state.status === "error" && !state.fields && <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{t.error}</p>}
      <Button type="submit" disabled={pending} className="sm:col-span-2 sm:justify-self-start">
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
        {pending ? t.submitting : t.submit}
      </Button>
    </form>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={cn("flex flex-col", spacing.formFieldGap, wide && "sm:col-span-2")}>
      <span className="text-sm font-semibold text-ink-800">{label}</span>
      {children}
    </label>
  );
}
