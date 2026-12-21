"use client";

import { RotateCcw, Send } from "lucide-react";
import { useActionState } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { SubmitButton } from "@/components/admin/submit-button";
import { initialActionState } from "../../action-state";
import { resetTemplateAction, saveTemplateAction, testTemplateAction } from "./actions";

type Props = { templateKey: string; locale: string; subject: string; body: string; custom: boolean; variables: string[]; canEdit: boolean; previewHtml: string; previewSubject: string };

const field = "w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-body focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none disabled:bg-ink-50";

export function TemplateEditor({ templateKey, locale, subject, body, custom, variables, canEdit, previewHtml, previewSubject }: Props) {
  const [state, action] = useActionState(saveTemplateAction.bind(null, templateKey, locale), initialActionState);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <form action={action} className="space-y-3">
        <label className="block text-caption font-semibold text-ink-700">Subject
          <input name="subject" defaultValue={subject} disabled={!canEdit} maxLength={150} className={`${field} mt-1 h-9`} />
        </label>
        {state.errors?.subject && <p className="text-caption text-danger">{state.errors.subject}</p>}
        <label className="block text-caption font-semibold text-ink-700">Message
          <textarea name="body" defaultValue={body} disabled={!canEdit} rows={9} maxLength={2000} className={`${field} mt-1`} />
        </label>
        {state.errors?.body && <p className="text-caption text-danger">{state.errors.body}</p>}
        <p className="text-caption text-ink-500">Variables you can use: {variables.map((v) => <code key={v} className="mx-0.5 rounded bg-ink-100 px-1">{`{{${v}}}`}</code>)}. Anything else is removed.</p>
        {state.message && <p role="status" className={state.ok ? "text-caption text-success" : "text-caption text-danger"}>{state.message}</p>}
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <SubmitButton size="sm">Save template</SubmitButton>
            <ActionButton action={testTemplateAction.bind(null, templateKey, locale)} success="Test email sent to you" variant="outline"><Send className="size-4" aria-hidden /> Send me a test</ActionButton>
            {custom && <ActionButton action={resetTemplateAction.bind(null, templateKey, locale)} success="Reset to the built-in text" variant="ghost"><RotateCcw className="size-4" aria-hidden /> Reset</ActionButton>}
          </div>
        )}
      </form>
      <div>
        <p className="mb-1 text-caption font-semibold text-ink-700">Preview · {previewSubject}</p>
        <iframe title="Email preview" sandbox="" srcDoc={previewHtml} className="h-[26rem] w-full rounded-lg border border-ink-100 bg-white" />
      </div>
    </div>
  );
}
