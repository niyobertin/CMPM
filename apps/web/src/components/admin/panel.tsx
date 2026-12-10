import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";

type PanelProps = { title?: string; description?: string; children: ReactNode; className?: string; actions?: ReactNode };

/** White card that groups related admin content. */
export function Panel({ title, description, children, className, actions }: PanelProps) {
  return (
    <section className={cn("rounded-xl border border-ink-100 bg-white shadow-xs", spacing.panelPadding, className)}>
      {(title || actions) && (
        <div className={cn(spacing.panelHeaderMargin, "flex items-start justify-between gap-4")}>
          <div className="flex flex-col gap-1">
            {title && <h2 className="text-title font-bold text-ink-900">{title}</h2>}
            {description && <p className="text-body text-ink-500">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
