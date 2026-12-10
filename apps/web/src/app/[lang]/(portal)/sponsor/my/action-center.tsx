import { formatMoney } from "@cmp/shared/donations/config";
import { CircleAlert, Clock, HeartHandshake, type LucideIcon } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/fill";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { LocalizedLink } from "@/components/ui/localized-link";

type Action = { id: string; icon: LucideIcon; tone: string; title: string; text: string; href: string; cta: string };

/** Things worth the sponsor's attention: failed or pending payments, and their children still short of their goal. */
function actionsFor(portal: SponsorPortal, t: Dictionary["portal"], locale: Locale): Action[] {
  const failed = portal.gifts.filter((g) => g.status === "failed").length;
  const pending = portal.gifts.filter((g) => g.status === "pending").length;
  const actions: Action[] = [];
  if (failed) actions.push({ id: "failed", icon: CircleAlert, tone: "bg-danger/10 text-danger", title: t.actions.failedTitle, text: fill(t.actions.failedText, { count: failed }), href: "/sponsor/my?tab=payments", cta: t.actions.review });
  if (pending) actions.push({ id: "pending", icon: Clock, tone: "bg-warning/10 text-warning", title: t.actions.pendingTitle, text: fill(t.actions.pendingText, { count: pending }), href: "/sponsor/my?tab=payments", cta: t.actions.review });
  for (const child of portal.children) {
    const left = child.goalMinor - child.funding.received;
    if (left > 0 && child.code) actions.push({ id: child.id, icon: HeartHandshake, tone: "bg-accent-100 text-accent-700", title: fill(t.actions.childTitle, { name: child.fullName }), text: fill(t.actions.childText, { amount: formatMoney(left, "RWF", intlLocales[locale]) }), href: `/sponsor/child/${child.code}#give`, cta: t.actions.give });
  }
  return actions;
}

type ActionCenterProps = { portal: SponsorPortal; t: Dictionary["portal"]; locale: Locale };

export function ActionCenter({ portal, t, locale }: ActionCenterProps) {
  const actions = actionsFor(portal, t, locale);
  if (actions.length === 0) return null;
  return (
    <section className="mb-6 rounded-xl border border-ink-100 bg-white shadow-xs">
      <h2 className="flex items-center gap-2 border-b border-ink-100 px-5 py-4 text-title font-bold sm:px-6">
        {t.actions.title} <span className="rounded-full bg-accent-100 px-2 py-0.5 text-xs font-bold text-accent-700">{actions.length}</span>
      </h2>
      <ul className="divide-y divide-ink-100">
        {actions.map((action) => (
          <li key={action.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", action.tone)}><action.icon className="size-4" aria-hidden /></span>
            <div className="min-w-0 flex-1 text-body">
              <p className="font-semibold">{action.title}</p>
              <p className="text-ink-600">{action.text}</p>
            </div>
            <LocalizedLink href={action.href} className="shrink-0 text-body font-semibold text-brand-700 hover:underline">{action.cta}</LocalizedLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
