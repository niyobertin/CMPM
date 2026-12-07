"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import { giftCategories, giftDeliveries } from "@cmp/shared/donations/gift-validation";
import { offerGift } from "@/app/[lang]/donate/gift-action";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { FormExtras } from "@/components/forms/form-extras";
import { inputStyles } from "@/components/forms/field";

type GiftFormProps = { t: Dictionary["gift"]; labels: Dictionary["donation"] };

/** In-kind gift offer (CMPM-10). Keeps what was typed if the API rejects a field. */
export function GiftForm({ t, labels }: GiftFormProps) {
  const [state, formAction, pending] = useActionState(offerGift, { status: "idle" });
  const invalid = (field: string) => Boolean(state.fields?.[field]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state.status === "success") {
    return (
      <p role="status" className="flex items-start gap-3 rounded-2xl bg-white p-6 text-lg font-medium text-brand-800 shadow-card">
        <CheckCircle2 className="mt-1 size-6 shrink-0 text-brand-600" aria-hidden /> {fill(t.success, { reference: state.reference ?? "" })}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative grid gap-5 rounded-3xl bg-white p-5 shadow-card sm:grid-cols-2 sm:p-8">
      <FormExtras />
      <Field label={t.category}>
        <select name="category" className={inputStyles} defaultValue="clothing">
          {giftCategories.map((category) => <option key={category} value={category}>{t.categories[category]}</option>)}
        </select>
      </Field>
      <Field label={t.delivery}>
        <select name="delivery" className={inputStyles} defaultValue="drop_off">
          {giftDeliveries.map((delivery) => <option key={delivery} value={delivery}>{t.deliveries[delivery]}</option>)}
        </select>
      </Field>
      <Field label={t.description} wide>
        <textarea name="description" rows={3} required aria-invalid={invalid("description") || undefined} className={inputStyles} />
      </Field>
      <Field label={t.quantity}>
        <input name="quantity" type="number" min={1} inputMode="numeric" required aria-invalid={invalid("quantity") || undefined} className={inputStyles} />
      </Field>
      <Field label={t.unit}>
        <input name="unit" placeholder={t.unitHint} required aria-invalid={invalid("unit") || undefined} className={inputStyles} />
      </Field>
      <Field label={t.estimatedValue}>
        <input name="estimatedValue" type="number" min={0} inputMode="numeric" className={inputStyles} />
      </Field>
      <Field label={t.intendedFor}>
        <input name="intendedFor" className={inputStyles} />
      </Field>
      <Field label={labels.name}>
        <input name="name" autoComplete="name" required aria-invalid={invalid("name") || undefined} className={inputStyles} />
      </Field>
      <Field label={labels.organizationName}>
        <input name="organization" autoComplete="organization" className={inputStyles} />
      </Field>
      <Field label={labels.email}>
        <input name="email" type="email" autoComplete="email" aria-invalid={invalid("email") || undefined} className={inputStyles} />
      </Field>
      <Field label={labels.phone}>
        <input name="phone" type="tel" autoComplete="tel" className={inputStyles} />
      </Field>
      {state.status === "error" && <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{t.error}</p>}
      <Button type="submit" disabled={pending} className="sm:col-span-2 sm:justify-self-start">
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
        {pending ? t.submitting : t.submit}
      </Button>
    </form>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={cn("flex flex-col gap-1.5", wide && "sm:col-span-2")}>
      <span className="text-sm font-semibold text-ink-800">{label}</span>
      {children}
    </label>
  );
}
