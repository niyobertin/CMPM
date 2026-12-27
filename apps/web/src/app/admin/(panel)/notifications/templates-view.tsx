import { locales } from "@cmp/shared/locales";
import Link from "next/link";
import { Panel } from "@/components/admin/panel";
import { cn } from "@/lib/cn";
import { listTemplates, previewTemplate } from "@/cms/notifications-store";
import { TemplateEditor } from "./template-editor";

type Params = Record<string, string | undefined>;

const labels: Record<string, string> = { "sponsor.payment-received": "Payment received", "sponsor.payment-failed": "Payment failed", "sponsor.payment-reminder": "Late payment reminder", "sponsor.renewal-upcoming": "Renewal reminder" };

/** Sponsor email templates: choose one and a language, edit the wording, preview it exactly as sent, send yourself a test. */
export async function TemplatesView({ params, canEdit }: { params: Params; canEdit: boolean }) {
  const { templates, variables } = await listTemplates();
  const keys = [...new Set(templates.map((template) => template.key))];
  const key = keys.includes(params.key ?? "") ? (params.key as string) : keys[0];
  const locale = (locales as readonly string[]).includes(params.locale ?? "") ? (params.locale as string) : "en";
  const current = templates.find((template) => template.key === key && template.locale === locale)!;
  const preview = await previewTemplate(key, locale);
  const href = (nextKey: string, nextLocale: string) => `/admin/notifications?tab=templates&key=${nextKey}&locale=${nextLocale}`;
  return (
    <div className="grid gap-4 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="Templates" className="rounded-xl border border-ink-100 bg-white p-2 shadow-xs">
        {keys.map((item) => <Link key={item} href={href(item, locale)} className={cn("block rounded-lg px-3 py-2 text-body", item === key ? "bg-brand-50 font-bold text-brand-900" : "text-ink-700 hover:bg-ink-50")}>{labels[item] ?? item}</Link>)}
      </nav>
      <Panel title={labels[key] ?? key} description="Names, amounts, dates and references are filled in when the email is sent.">
        <div role="tablist" aria-label="Language" className="mb-3 flex gap-1">
          {locales.map((item) => <Link key={item} role="tab" aria-selected={item === locale} href={href(key, item)} className={cn("rounded-lg px-3 py-1.5 text-caption font-bold uppercase", item === locale ? "bg-brand-700 text-white" : "bg-ink-100 text-ink-700 hover:bg-ink-200")}>{item}{templates.find((t) => t.key === key && t.locale === item)?.custom ? " •" : ""}</Link>)}
        </div>
        <TemplateEditor key={`${key}-${locale}`} templateKey={key} locale={locale} subject={current.subject} body={current.body} custom={current.custom} variables={variables} canEdit={canEdit} previewHtml={preview.html} previewSubject={preview.subject} />
      </Panel>
    </div>
  );
}
