export type Bar = { label: string; value: number; display: string; hint: string };

/** Horizontal bars of one measure, largest first, each labelled with its own figure. */
export function BarList({ bars }: { bars: Bar[] }) {
  if (bars.length === 0) return <p className="py-8 text-center text-body text-ink-500">No confirmed gifts for these filters.</p>;
  const max = Math.max(...bars.map((bar) => bar.value));
  return (
    <ul className="space-y-3">
      {[...bars].sort((a, b) => b.value - a.value).map((bar) => (
        <li key={bar.label} title={`${bar.label}: ${bar.display} (${bar.hint})`}>
          <div className="flex items-baseline justify-between gap-3 text-body">
            <span className="truncate font-semibold text-ink-800">{bar.label}</span>
            <span className="shrink-0 tabular-nums text-ink-900">{bar.display} <span className="text-caption text-ink-500">· {bar.hint}</span></span>
          </div>
          <div className="mt-1 h-2 rounded-r bg-ink-50">
            <div className="h-full rounded-r bg-brand-600" style={{ width: `${max > 0 ? (bar.value / max) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
