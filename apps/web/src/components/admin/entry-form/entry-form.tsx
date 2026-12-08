"use client";

import { ExternalLink, Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import type { ActionState } from "@/app/admin/action-state";
import type { PickerItem } from "@/app/admin/(panel)/media/actions";
import type { FieldDef } from "@cmp/shared/fields";
import type { LocalizedText } from "@cmp/shared/localized";
import { locales, type Locale } from "@/i18n/config";
import { buttonStyles } from "@/components/ui/button";
import { helpClass, inputClass, labelClass } from "../controls";
import { FormMessage } from "../form-message";
import { errorFor, rulesFromFields } from "../field-rules";
import { FieldError } from "@/components/forms/field-error";
import { useInlineValidation } from "@/components/forms/inline-validation";
import { Select } from "@/components/ui/select";
import { MediaProvider } from "../media-picker";
import { Panel } from "../panel";
import { FieldInput } from "./field-input";
import { LocaleTabs } from "./locale-tabs";

export type EntryValues = { slug: string; status: "draft" | "published"; data: Record<string, unknown> };

type EntryFormProps = {
  fields: FieldDef[];
  initial: EntryValues | null;
  media: PickerItem[];
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  publicUrl?: string;
  slugPrefix?: string;
  readOnly?: boolean;
  /** In a modal: called after a successful save (the modal closes and the list refreshes). */
  onDone?: () => void;
};

type Missing = Record<Locale, number>;

/** Untranslated localized fields per language, from the saved values. */
function countMissing(fields: FieldDef[], data: Record<string, unknown>): Missing {
  const missing = Object.fromEntries(locales.map((l) => [l, 0])) as Missing;
  for (const field of fields.filter((f) => f.kind === "localized")) {
    const text = data[field.name] as LocalizedText | undefined;
    for (const locale of locales) if (text?.en && !text[locale]?.trim()) missing[locale] += 1;
  }
  return missing;
}

/** Same count, read from the live inputs while the editor types. */
function countMissingInForm(form: HTMLFormElement): Missing {
  const missing = Object.fromEntries(locales.map((l) => [l, 0])) as Missing;
  const english = form.querySelectorAll<HTMLInputElement>('[data-translatable][data-locale="en"]');
  english.forEach((input) => {
    if (!input.value.trim() || input.name.includes(".alt.")) return;
    const base = input.name.slice(0, -".en".length);
    for (const locale of locales) {
      const other = form.elements.namedItem(`${base}.${locale}`) as HTMLInputElement | null;
      if (!other?.value.trim()) missing[locale] += 1;
    }
  });
  return missing;
}

export function EntryForm({ fields, initial, media, action, publicUrl, slugPrefix, readOnly, onDone }: EntryFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const router = useRouter();
  const inline = useInlineValidation(rulesFromFields(fields), state.errors);
  const handled = useRef(state);
  useEffect(() => {
    if (!onDone || state === handled.current || !state.ok) return;
    handled.current = state;
    onDone();
    router.refresh();
  }, [state, onDone, router]);
  const [active, setActive] = useState<Locale>("en");
  const [missing, setMissing] = useState(() => countMissing(fields, initial?.data ?? {}));
  const data = initial?.data ?? {};

  // Submit manually so React does not reset the inputs when validation fails.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inline.validateAll(event.currentTarget)) {
      setActive("en"); // required text is checked in English, the fallback language
      return;
    }
    const form = new FormData(event.currentTarget);
    if (onDone) form.set("_modal", "1");
    startTransition(() => formAction(form));
  };

  return (
    <MediaProvider initial={media}>
      <form onSubmit={submit} onBlur={inline.formProps.onBlur} noValidate onInput={(e) => { setMissing(countMissingInForm(e.currentTarget)); inline.formProps.onInput(e); }} className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <fieldset disabled={readOnly} className="min-w-0 space-y-6">
          <div className={onDone ? "sticky -top-5 z-10 -mx-1 bg-white/95 px-1 py-2 backdrop-blur" : "sticky top-20 z-10 -mx-1 bg-ink-50/95 px-1 py-2 backdrop-blur"}>
            <LocaleTabs active={active} onChange={setActive} missing={missing} />
          </div>
          {active !== "en" && (
            <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-ink-700">
              Empty fields fall back to English on the {active.toUpperCase()} site.
            </p>
          )}
          <Panel className="space-y-5">
            {fields.map((field) => (
              <FieldInput key={field.name} field={field} value={data[field.name]} active={active} error={errorFor(field, inline.errors)} />
            ))}
          </Panel>
        </fieldset>
        <PublishPanel initial={initial} state={state} pending={pending} publicUrl={publicUrl} slugPrefix={slugPrefix} readOnly={readOnly} slugError={inline.errors.slug} />
      </form>
    </MediaProvider>
  );
}

type PublishPanelProps = {
  initial: EntryValues | null;
  state: ActionState;
  pending: boolean;
  publicUrl?: string;
  slugPrefix?: string;
  readOnly?: boolean;
  slugError?: string;
};

function PublishPanel({ initial, state, pending, publicUrl, slugPrefix, readOnly, slugError }: PublishPanelProps) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
      <Panel title="Publishing" className="space-y-4">
        <FormMessage state={state} />
        <div>
          <label htmlFor="status" className={labelClass}>Status</label>
          <Select id="status" name="status" defaultValue={initial?.status ?? "draft"} disabled={readOnly}
            options={[{ value: "draft", label: "Draft (hidden)" }, { value: "published", label: "Published (visible)" }]} />
        </div>
        <div>
          <label htmlFor="slug" className={labelClass}>Web address</label>
          <input id="slug" name="slug" defaultValue={initial?.slug ?? ""} placeholder="made from the title" className={inputClass} disabled={readOnly} />
          {slugPrefix && <p className={helpClass}>{slugPrefix}/<em>address</em></p>}
          <FieldError name="slug" message={slugError} />
        </div>
        {!readOnly && (
          <button type="submit" disabled={pending} className={buttonStyles({ size: "md", className: "w-full" })}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {pending ? "Saving…" : "Save"}
          </button>
        )}
        {publicUrl && initial?.status === "published" && (
          <a href={publicUrl} target="_blank" className="flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            View on website <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </Panel>
    </aside>
  );
}
