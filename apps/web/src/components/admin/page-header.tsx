import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import { AdminTrail } from "./admin-trail";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  /** Trail above the title. Left out on dashboard pages, it is worked out from the address; the sponsor portal passes its own. */
  breadcrumbs?: { label: string; items: Crumb[] };
};

export function PageHeader({ title, description, actions, eyebrow, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {breadcrumbs ? <Breadcrumbs {...breadcrumbs} className="mb-2" /> : <AdminTrail current={title} />}
        {eyebrow && <div className="mb-1 text-body text-ink-500">{eyebrow}</div>}
        <h1 className="text-heading font-extrabold text-ink-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-body text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
