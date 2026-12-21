"use client";

import { useState, useTransition } from "react";
import { setNotificationPreference } from "./actions";

type Props = { title: string; note: string; emailLabel: string; categories: { key: string; label: string }[]; initial: Record<string, Record<string, boolean>> };

/** One switch per kind of optional email; saves at once. Receipts and payment problems are not on this list. */
export function NotificationPreferences({ title, note, emailLabel, categories, initial }: Props) {
  const [values, setValues] = useState(initial);
  const [, startTransition] = useTransition();
  const change = (category: string, enabled: boolean) => {
    const before = values;
    setValues({ ...values, [category]: { ...values[category], email: enabled } });
    startTransition(async () => {
      try {
        await setNotificationPreference(category, enabled);
      } catch {
        setValues(before);
      }
    });
  };
  return (
    <section aria-labelledby="notify-prefs" className="mt-6 border-t border-ink-100 pt-4">
      <h3 id="notify-prefs" className="text-title font-bold text-ink-900">{title}</h3>
      <p className="mt-1 text-caption text-ink-500">{note}</p>
      <ul className="mt-2 divide-y divide-ink-100">
        {categories.map(({ key, label }) => (
          <li key={key}>
            <label className="flex items-center justify-between gap-3 py-2 text-body">
              <span>{label} <span className="text-caption text-ink-500">· {emailLabel}</span></span>
              <input type="checkbox" role="switch" checked={values[key]?.email ?? true} onChange={(event) => change(key, event.target.checked)} className="size-4 accent-brand-700" />
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
