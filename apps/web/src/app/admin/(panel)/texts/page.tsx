import type { Metadata } from "next";
import { can } from "@cmp/shared/permissions";
import { textGroups } from "@cmp/shared/texts";
import { requirePermission } from "@/auth/guard";
import { locales, type Locale } from "@/i18n/config";
import { applyTexts, getBaseDictionaries, getEditedTexts, type Dictionary } from "@/i18n/dictionaries";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { saveTextsAction } from "./actions";
import { TextsModal } from "./texts-modal";

export const metadata: Metadata = { title: "Page texts" };

function valueAt(dictionary: Dictionary, path: string): string {
  const value = path.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dictionary);
  return typeof value === "string" ? value : "";
}

function byKey(dictionaries: Record<Locale, Dictionary>, keys: string[]): Record<string, Record<Locale, string>> {
  return Object.fromEntries(keys.map((key) => [key, Object.fromEntries(locales.map((locale) => [locale, valueAt(dictionaries[locale], key)])) as Record<Locale, string>]));
}

export default async function TextsPage() {
  const user = await requirePermission("content:read");
  const [base, edited] = await Promise.all([getBaseDictionaries(), getEditedTexts()]);
  const current = Object.fromEntries(locales.map((locale) => [locale, applyTexts(base[locale], edited, locale)])) as Record<Locale, Dictionary>;
  const canWrite = can(user.role, "content:write");

  return (
    <>
      <PageHeader title="Page texts" description="Headings and short texts that appear on the website pages, in all four languages. Edited texts are marked." />
      <div className="space-y-6">
        {textGroups.map((group) => {
          const keys = group.texts.map((t) => t.key);
          const values = byKey(current, keys);
          const defaults = byKey(base, keys);
          return (
            <Panel key={group.id} title={group.label} actions={canWrite && <TextsModal group={group} values={values} defaults={defaults} action={saveTextsAction.bind(null, group.id)} />}>
              <dl className="divide-y divide-ink-100">
                {group.texts.map((text) => (
                  <div key={text.key} className="grid gap-1 py-2.5 sm:grid-cols-[14rem_1fr]">
                    <dt className="text-sm font-semibold text-ink-600">
                      {text.label}
                      {edited[text.key] && <span className="ml-2 rounded-full bg-accent-500/10 px-2 text-xs text-accent-700">edited</span>}
                    </dt>
                    <dd className="line-clamp-2 text-sm">{values[text.key].en}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
