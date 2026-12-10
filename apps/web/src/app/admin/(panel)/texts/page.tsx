import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { textGroups, type TextGroup, type TextOverrides } from "@cmp/shared/texts";
import { requirePermission } from "@/auth/guard";
import { locales, type Locale } from "@/i18n/config";
import { applyTexts, getBaseDictionaries, getEditedTexts, type Dictionary } from "@/i18n/dictionaries";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { cn } from "@/lib/cn";
import { writingLocale } from "../content/shared";
import { saveTextsAction } from "./actions";
import { TextsModal } from "./texts-modal";

export const metadata: Metadata = { title: "Page texts" };

type Values = Record<string, Record<Locale, string>>;

function valueAt(dictionary: Dictionary, path: string): string {
  const value = path.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dictionary);
  return typeof value === "string" ? value : "";
}

function byKey(dictionaries: Record<Locale, Dictionary>, keys: string[]): Values {
  return Object.fromEntries(keys.map((key) => [key, Object.fromEntries(locales.map((locale) => [locale, valueAt(dictionaries[locale], key)])) as Record<Locale, string>]));
}

const isEdited = (edited: TextOverrides, key: string, locale: Locale) => Boolean(edited[key]?.[locale]?.trim());

export default async function TextsPage() {
  const user = await requirePermission("content:read");
  const [base, edited, locale] = await Promise.all([getBaseDictionaries(), getEditedTexts(), writingLocale()]);
  const current = Object.fromEntries(locales.map((l) => [l, applyTexts(base[l], edited, l)])) as Record<Locale, Dictionary>;
  const canWrite = can(user.role, "content:write");

  return (
    <>
      <PageHeader
        title="Page texts"
        description="Headings and short texts on the website pages, in all four languages. Each language is edited separately; a green language tag means your own text, grey means the built-in one."
      />
      <div className="space-y-6">
        {textGroups.map((group) => {
          const keys = group.texts.map((t) => t.key);
          return (
            <TextGroupPanel
              key={group.id} group={group} locale={locale} edited={edited} values={byKey(current, keys)}
              actions={canWrite && <TextsModal group={group} values={byKey(current, keys)} defaults={byKey(base, keys)} startLocale={locale} action={saveTextsAction.bind(null, group.id)} />}
            />
          );
        })}
      </div>
    </>
  );
}

type GroupProps = { group: TextGroup; locale: Locale; edited: TextOverrides; values: Values; actions: React.ReactNode };

function TextGroupPanel({ group, locale, edited, values, actions }: GroupProps) {
  const editedCount = group.texts.filter((text) => locales.some((l) => isEdited(edited, text.key, l))).length;
  const description = editedCount ? `${editedCount} of ${group.texts.length} texts changed` : `${group.texts.length} texts, all built-in`;
  return (
    <Panel title={group.label} description={description} actions={<div className="flex shrink-0 items-center gap-2">{group.path && <ViewPage path={group.path} locale={locale} />}{actions}</div>}>
      <dl className="divide-y divide-ink-100">
        {group.texts.map((text) => (
          <div key={text.key} className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-4">
            <dt className="space-y-1.5">
              <span className="block text-body font-semibold text-ink-700">{text.label}</span>
              <LanguageTags edited={edited} textKey={text.key} />
            </dt>
            <dd className="line-clamp-3 text-body text-ink-900" lang={locale}>{values[text.key][locale] || values[text.key].en}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** EN FR SW RW: green when that language has its own text, grey when it shows the built-in one. */
function LanguageTags({ edited, textKey }: { edited: TextOverrides; textKey: string }) {
  return (
    <span className="flex gap-1" aria-label="Changed languages">
      {locales.map((l) => {
        const own = isEdited(edited, textKey, l);
        return (
          <span key={l} title={own ? `${l.toUpperCase()}: your text` : `${l.toUpperCase()}: built-in text`} className={cn("rounded px-1.5 text-caption font-semibold uppercase", own ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-400")}>
            {l}
          </span>
        );
      })}
    </span>
  );
}

function ViewPage({ path, locale }: { path: string; locale: Locale }) {
  return (
    <a href={`/${locale}${path === "/" ? "" : path}`} target="_blank" aria-label="View page on the website" title="View page on the website" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-body font-semibold text-brand-700 hover:bg-brand-50">
      <span className="hidden sm:inline">View page</span> <ExternalLink className="size-4 sm:size-3.5" aria-hidden />
    </a>
  );
}
