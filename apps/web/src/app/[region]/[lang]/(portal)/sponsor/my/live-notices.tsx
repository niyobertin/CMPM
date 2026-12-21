"use client";

import { Bell, CircleAlert, CircleCheck, Mail } from "lucide-react";
import { useTransition } from "react";
import { useLiveNotifications } from "@/components/admin/use-live-notifications";
import { cn } from "@/lib/cn";
import type { SponsorNotificationFeed } from "@/lib/sponsor-session";

type Labels = { markAll: string; unread: string };

const icons = { success: CircleCheck, warning: CircleAlert, critical: CircleAlert, info: Bell } as const;

/** Notifications stored for this sponsor: new ones appear live, unread ones are marked, one button reads them all. */
export function LiveNotices({ feed, labels, formatDate }: { feed: SponsorNotificationFeed; labels: Labels; formatDate: Record<string, string> }) {
  const { items, unread, markRead, markAllRead } = useLiveNotifications({ endpoint: "/api/sponsor/notifications", initial: feed });
  const [, startTransition] = useTransition();
  if (items.length === 0) return null;
  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-caption font-semibold text-ink-600" aria-live="polite">{unread > 0 ? `${labels.unread} (${unread})` : ""}</span>
        <button type="button" disabled={unread === 0} onClick={() => startTransition(() => void markAllRead())} className="text-caption font-semibold text-brand-700 hover:underline disabled:text-ink-400 disabled:no-underline">{labels.markAll}</button>
      </div>
      <ul className="divide-y divide-ink-100 rounded-xl border border-ink-100">
        {items.map((item) => {
          const Icon = icons[item.severity as keyof typeof icons] ?? Mail;
          return (
            <li key={item.id}>
              <button type="button" onClick={() => void markRead(item.id)} className={cn("flex w-full gap-3 px-3 py-3 text-left text-body hover:bg-ink-50", !item.read && "bg-brand-50/60")}>
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", item.severity === "warning" ? "bg-accent-500/15 text-accent-700" : "bg-brand-50 text-brand-700")}><Icon className="size-4" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block", item.read ? "text-ink-700" : "font-semibold text-ink-900")}>{item.title}</span>
                  {item.body && <span className="block text-caption text-ink-500">{item.body}</span>}
                  <span className="block text-caption text-ink-400">{formatDate[item.id]}</span>
                </span>
                {!item.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
