import type { ReactNode } from "react";

type PageHeaderProps = { title: string; description?: string; actions?: ReactNode; eyebrow?: ReactNode };

export function PageHeader({ title, description, actions, eyebrow }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="mb-1 text-body text-ink-500">{eyebrow}</div>}
        <h1 className="text-heading font-extrabold text-ink-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-body text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
