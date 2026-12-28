import Link from "next/link";
import { cn } from "@/lib/cn";

export type TabItem = { id: string; label: string; href?: string; count?: number };

type TabBarProps = { tabs: TabItem[]; active: string; label: string; onSelect?: (id: string) => void };

/** Scrollable underline tabs. Pass `href`s for page tabs (server-rendered) or `onSelect` for in-page filters. */
export function TabBar({ tabs, active, label, onSelect }: TabBarProps) {
  return (
    <nav aria-label={label} className="mb-3 overflow-x-auto overflow-y-hidden border-b border-ink-200">
      <ul className="flex min-w-max gap-1">
        {tabs.map((tab) => {
          const current = tab.id === active;
          const className = cn("-mb-px inline-flex items-center gap-1.5 border-b-2 px-4 py-3 text-body font-bold whitespace-nowrap transition-colors", current ? "border-brand-800 text-brand-900" : "border-transparent text-ink-600 hover:text-ink-900");
          const text = <>{tab.label}{tab.count !== undefined && <span className="tabular-nums">({tab.count})</span>}</>;
          return (
            <li key={tab.id}>
              {tab.href ? (
                <Link href={tab.href} replace scroll={false} aria-current={current ? "page" : undefined} className={className}>{text}</Link>
              ) : (
                <button type="button" onClick={() => onSelect?.(tab.id)} aria-current={current ? "page" : undefined} className={className}>{text}</button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
