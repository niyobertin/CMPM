"use client";

import { ExternalLink, Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import type { ActionState } from "@/app/admin/action-state";
import type { PickerItem } from "@/app/admin/(panel)/media/actions";
import type { FieldDef } from "@cmp/shared/fields";
import type { LocalizedText } from "@cmp/shared/localized";
import { localeNames, locales, type Locale } from "@/i18n/config";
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
import { useSuccessToast } from "@/components/ui/use-success-toast";

export type EntryValues = { slug: string; status: "draft" | "published"; data: Record<string, unknown> };

type EntryFormProps = {
  fields: FieldDef[];
  initial: EntryValues | null;
  media: PickerItem[];
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  publicUrl?: string;
  slugPrefix?: string;
  readOnly?: boolean;
  /** The language picked on the public website; new text is written in it. */
  locale: Locale;
  /** In a modal: called after a successful save (the modal closes and the list refreshes). */
  onDone?: () => void;
};

/** The language to write in: the website language, unless the entry was written in another one. */
function startLocale(fields: FieldDef[], data: Record<string, unknown>, preferred: Locale): Locale {
  const first = fields.find((f) => f.kind === "localized");
  const text = first ? (data[first.name] as LocalizedText | undefined) : undefined;
  if (!text || text[preferred]?.trim()) return preferred;
  return locales.find((l) => text[l]?.trim()) ?? preferred;
}

export function EntryForm({ fields, initial, media, action, publicUrl, slugPrefix, readOnly, locale, onDone }: EntryFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const router = useRouter();
  const data = initial?.data ?? {};
  const [active, setActive] = useState<Locale>(() => startLocale(fields, data, locale));
  const inline = useInlineValidation(rulesFromFields(fields, active), state.errors);
  useSuccessToast(state);
  const handled = useRef(state);
  useEffect(() => {
    if (!onDone || state === handled.current || !state.ok) return;
    handled.current = state;
    onDone();
    router.refresh();
  }, [state, onDone, router]);

  // Submit manually so React does not reset the inputs when validation fails.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inline.validateAll(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    if (onDone) form.set("_modal", "1");
    startTransition(() => formAction(form));
  };

  return (
    <MediaProvider initial={media}>
      <form onSubmit={submit} onBlur={inline.formProps.onBlur} noValidate onInput={inline.formProps.onInput} className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <fieldset disabled={readOnly} className="min-w-0 space-y-6">
          <Panel className="space-y-5">
            {fields.map((field) => (
              <FieldInput key={field.name} field={field} value={data[field.name]} active={active} error={errorFor(field, inline.errors, active)} />
            ))}
          </Panel>
        </fieldset>
        <PublishPanel language={<LanguageChoice value={active} onChange={setActive} detected={locale} disabled={readOnly} />} initial={initial} state={state} pending={pending} publicUrl={publicUrl} slugPrefix={slugPrefix} readOnly={readOnly} slugError={inline.errors.slug} />
      </form>
    </MediaProvider>
  );
}

type PublishPanelProps = {
  language: React.ReactNode;
  initial: EntryValues | null;
  state: ActionState;
  pending: boolean;
  publicUrl?: string;
  slugPrefix?: string;
  readOnly?: boolean;
  slugError?: string;
};

function PublishPanel({ language, initial, state, pending, publicUrl, slugPrefix, readOnly, slugError }: PublishPanelProps) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
      <Panel title="Publishing" className="space-y-4">
        <FormMessage state={state} />
        {language}
        <div>
          <label htmlFor="status" className={labelClass}>Status</label>
          <Select id="status" name="_entryStatus" defaultValue={initial?.status ?? "draft"} disabled={readOnly}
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
          <a href={publicUrl} target="_blank" className="flex items-center justify-center gap-1.5 text-body font-semibold text-brand-700 hover:underline">
            View on website <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </Panel>
    </aside>
  );
}

type LanguageChoiceProps = { value: Locale; onChange: (locale: Locale) => void; detected: Locale; disabled?: boolean };

/** Which language this entry is written in. Starts on the website language; change it to translate. */
function LanguageChoice({ value, onChange, detected, disabled }: LanguageChoiceProps) {
  return (
    <div>
      <label htmlFor="writing-language" className={labelClass}>Writing in</label>
      <Select id="writing-language" value={value} onChange={(next) => onChange(next as Locale)} disabled={disabled}
        options={locales.map((l) => ({ value: l, label: l === detected ? `${localeNames[l]} (website language)` : localeNames[l] }))} />
      <p className={helpClass}>Visitors in other languages see this text until it is translated.</p>
    </div>
  );
}
