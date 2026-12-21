"use client";

import { useState, useTransition } from "react";
import { runWithToast } from "@/components/ui/run-with-toast";
import { setPreferenceAction } from "./actions";

const channelLabels: Record<string, string> = { in_app: "In-app", email: "Email" };

type Props = { categories: { key: string; label: string }[]; channels: string[]; initial: Record<string, Record<string, boolean>> };

/** One switch per category and channel; each saves at once and rolls back if the save fails. */
export function PreferenceToggles({ categories, channels, initial }: Props) {
  const [values, setValues] = useState(initial);
  const [, startTransition] = useTransition();
  const change = (category: string, channel: string, enabled: boolean) => {
    const before = values;
    setValues({ ...values, [category]: { ...values[category], [channel]: enabled } });
    startTransition(async () => {
      try {
        await runWithToast(() => setPreferenceAction(category, channel, enabled), "Preference saved");
      } catch {
        setValues(before);
      }
    });
  };
  return (
    <table className="w-full text-left text-caption">
      <thead className="text-ink-600"><tr><th scope="col" className="py-2 font-semibold">Category</th>{channels.map((c) => <th key={c} scope="col" className="px-3 py-2 text-center font-semibold">{channelLabels[c] ?? c}</th>)}</tr></thead>
      <tbody className="divide-y divide-ink-100">
        {categories.map(({ key, label }) => (
          <tr key={key}>
            <th scope="row" className="py-2 text-body font-semibold text-ink-900">{label}</th>
            {channels.map((channel) => (
              <td key={channel} className="px-3 py-2 text-center">
                <input type="checkbox" role="switch" checked={values[key]?.[channel] ?? false} onChange={(event) => change(key, channel, event.target.checked)} aria-label={`${label} by ${channelLabels[channel] ?? channel}`} className="size-4 accent-brand-700" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
