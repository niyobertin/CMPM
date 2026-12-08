"use client";

import { FileSpreadsheet, FolderPlus, Loader2, MessageSquarePlus, Send, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import type { SmsOverview } from "@/lib/api-types";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { FormMessage } from "@/components/admin/form-message";
import { ModalForm } from "@/components/admin/modal-form";
import { FieldError } from "@/components/forms/field-error";
import { rules, useInlineValidation } from "@/components/forms/inline-validation";
import { buttonStyles } from "@/components/ui/button";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { addContactAction, addGroupAction, addTemplateAction, importContactsAction, sendCampaignAction, type SmsImportState } from "./actions";

/** SMS count shown while typing: 160 characters per SMS (153 per part), 70/67 for non-Latin characters. */
function smsCount(body: string): { parts: number; chars: number } {
  const unicode = /[^\n\r\x20-\x7E£¥èéùìòÇØøÅåÆæßÉ¡¿ÄÖÑÜ§äöñüà€]/.test(body);
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  return { chars: body.length, parts: body.length <= single ? 1 : Math.ceil(body.length / multi) };
}

const phoneRule = rules.rwandaPhone("Enter a Rwandan mobile number, e.g. 078 123 4567.");

export function AddContactButton() {
  return (
    <ModalButton label={<><UserPlus className="size-4" aria-hidden /> Add contact</>} title="Add an SMS contact" variant="outline">
      {(close) => (
        <ModalForm action={addContactAction} rules={{ phone: phoneRule }} submitLabel="Save contact" onDone={close}>
          {(errors) => (
            <>
              <FormField name="name" label="Name"><input id="name" name="name" className={inputClass} /></FormField>
              <FormField name="phone" label="Mobile number" required error={errors.phone}><input {...fieldAria("phone", errors.phone)} type="tel" inputMode="tel" placeholder="078 123 4567" className={inputClass} /></FormField>
              <FormField name="locale" label="Language"><Select id="locale" name="locale" defaultValue="rw" options={[{ value: "rw", label: "Ikinyarwanda" }, { value: "en", label: "English" }, { value: "fr", label: "Français" }, { value: "sw", label: "Kiswahili" }]} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function ImportContactsButton() {
  return (
    <ModalButton label={<><FileSpreadsheet className="size-4" aria-hidden /> Import contacts</>} title="Import SMS contacts" description="Excel (.xlsx) or CSV with columns: name, phone, group, language. Groups are created automatically." variant="outline">
      {() => <ImportForm />}
    </ModalButton>
  );
}

function ImportForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<SmsImportState, FormData>(importContactsAction, {});
  const { errors, formProps, validateAll } = useInlineValidation({
    file: (_value, form) => { const file = form.get("file"); return file instanceof File && /\.(xlsx|csv)$/i.test(file.name) ? null : "Choose an .xlsx or .csv file."; },
  });
  useEffect(() => { if (state.ok) router.refresh(); }, [state, router]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };
  return (
    <form onSubmit={submit} {...formProps} className="space-y-4">
      <FormMessage state={state} />
      <div>
        <input id="file" name="file" type="file" accept=".xlsx,.csv" aria-invalid={errors.file ? true : undefined} aria-describedby={errors.file ? "file-error" : undefined} className="block text-sm" />
        <FieldError name="file" message={errors.file} />
      </div>
      {state.rowErrors && state.rowErrors.length > 0 && (
        <ul className="list-disc rounded-lg bg-danger/5 p-3 pl-8 text-sm">{state.rowErrors.map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}</ul>
      )}
      <div className="flex justify-end border-t border-ink-100 pt-4">
        <button type="submit" disabled={pending} className={buttonStyles({ size: "sm" })}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Import</button>
      </div>
    </form>
  );
}

export function NewGroupButton() {
  return (
    <ModalButton label={<><FolderPlus className="size-4" aria-hidden /> New group</>} title="New recipient group" variant="outline">
      {(close) => (
        <ModalForm action={addGroupAction} rules={{ name: rules.minLength(2, "Name the group.") }} submitLabel="Create group" onDone={close}>
          {(errors) => (
            <>
              <FormField name="name" label="Name" required error={errors.name}><input {...fieldAria("name", errors.name)} placeholder="e.g. Parents of sponsored children" className={inputClass} /></FormField>
              <FormField name="description" label="Description"><input id="description" name="description" className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

function MessageBox({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string }) {
  const { chars, parts } = smsCount(value);
  return (
    <FormField name="body" label="Message" required error={error} help="Use {name} to insert each contact's first name.">
      <textarea {...fieldAria("body", error)} rows={5} value={value} onChange={(e) => onChange(e.target.value)} maxLength={918} className={inputClass} />
      <p className="mt-1 text-right text-xs text-ink-500">{chars} characters · {parts} SMS per contact</p>
    </FormField>
  );
}

export function NewTemplateButton() {
  const [body, setBody] = useState("");
  return (
    <ModalButton label={<><MessageSquarePlus className="size-4" aria-hidden /> New template</>} title="New message template" variant="outline">
      {(close) => (
        <ModalForm action={addTemplateAction} rules={{ name: rules.minLength(2, "Name the template."), body: rules.minLength(2, "Write the message.") }} submitLabel="Save template" onDone={close}>
          {(errors) => (
            <>
              <FormField name="name" label="Name" required error={errors.name}><input {...fieldAria("name", errors.name)} className={inputClass} /></FormField>
              <MessageBox value={body} onChange={setBody} error={errors.body} />
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

type CampaignProps = { groups: SmsOverview["groups"]; templates: SmsOverview["templates"]; contacts: number; disabled: boolean };

export function NewCampaignButton({ groups, templates, contacts, disabled }: CampaignProps) {
  const [body, setBody] = useState("");
  const groupOptions = [{ value: "all", label: `Everyone (${contacts} contacts)` }, ...groups.map((g) => ({ value: g.id, label: `${g.name} (${g.members})` }))];
  return (
    <ModalButton label={<><Send className="size-4" aria-hidden /> New SMS campaign</>} title="Send an SMS campaign" description="Contacts who opted out are never included." size="lg">
      {(close) =>
        disabled ? <p className="text-sm text-ink-600">SMS is not configured yet. Add the provider account (AT_USERNAME, AT_API_KEY) and the approved sender ID on the server.</p> : (
          <ModalForm action={sendCampaignAction} rules={{ title: rules.minLength(2, "Give the campaign a name."), body: rules.minLength(2, "Write the message.") }} submitLabel="Send now" onDone={close}>
            {(errors) => (
              <>
                <FormField name="title" label="Campaign name" required error={errors.title}><input {...fieldAria("title", errors.title)} placeholder="e.g. Parents meeting, March" className={inputClass} /></FormField>
                <FormField name="groupId" label="Send to"><Select id="groupId" name="groupId" defaultValue="all" options={groupOptions} /></FormField>
                {templates.length > 0 && (
                  <FormField name="template" label="Start from a template">
                    <Select id="template" placeholder="Choose a template (optional)" options={templates.map((t) => ({ value: t.id, label: t.name }))} onChange={(value) => setBody(templates.find((t) => t.id === value)?.body ?? "")} />
                  </FormField>
                )}
                <MessageBox value={body} onChange={setBody} error={errors.body} />
              </>
            )}
          </ModalForm>
        )
      }
    </ModalButton>
  );
}
