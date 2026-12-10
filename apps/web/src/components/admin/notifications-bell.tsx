"use client";

import { Bell, CheckCheck, Mail, PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { NotificationFeed, StaffNotification } from "@/cms/letters-store";
import { cn } from "@/lib/cn";
import { markAllNotificationsRead, openNotification } from "./notification-actions";

const icons: Record<string, typeof Bell> = { "child-letter": PenLine, "contact-message": Mail };

function timeAgo(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" }).format(new Date(iso));
}

/** The bell: unread count, and a panel with the latest notifications. Each opens the page it is about. */
export function NotificationsBell({ feed }: { feed: NotificationFeed }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useCloseOnOutside(open, root, () => setOpen(false));
  const label = feed.unread > 0 ? `${feed.unread} unread notification${feed.unread > 1 ? "s" : ""}` : "Notifications";

  return (
    <div ref={root} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="true" aria-label={label} title={label} className="relative rounded-full p-2 text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900">
        <Bell className="size-6" aria-hidden />
        <span className={cn("absolute top-1 right-1 grid place-items-center rounded-full ring-2 ring-white", feed.unread > 0 ? "h-4 min-w-4 bg-accent-700 px-1 text-caption leading-none font-bold text-white" : "size-2.5 bg-brand-500")}>
          {feed.unread > 0 ? (feed.unread > 9 ? "9+" : feed.unread) : null}
        </span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card-hover">
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
            <p className="font-semibold">Notifications</p>
            {feed.unread > 0 && (
              <form action={markAllNotificationsRead}>
                <button type="submit" className="inline-flex items-center gap-1 text-caption font-semibold text-brand-700 hover:underline"><CheckCheck className="size-3.5" aria-hidden /> Mark all read</button>
              </form>
            )}
          </div>
          {feed.items.length === 0 ? <p className="px-4 py-8 text-center text-body text-ink-500">You&apos;re all caught up.</p> : (
            <ul className="max-h-[60vh] divide-y divide-ink-100 overflow-y-auto">
              {feed.items.map((item) => <NotificationRow key={item.id} item={item} />)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function NotificationRow({ item }: { item: StaffNotification }) {
  const Icon = icons[item.kind] ?? Bell;
  return (
    <li>
      <form action={openNotification.bind(null, item.id, item.link)}>
        <button type="submit" className={cn("flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-ink-50", !item.read && "bg-brand-50/60")}>
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", item.read ? "bg-ink-100 text-ink-500" : "bg-accent-500/15 text-accent-700")}><Icon className="size-4" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-body", item.read ? "text-ink-700" : "font-semibold text-ink-900")}>{item.title}</span>
            {item.body && <span className="block truncate text-caption text-ink-500">{item.body}</span>}
            <span className="block text-caption text-ink-400">{timeAgo(item.createdAt)}</span>
          </span>
          {!item.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-accent-700" aria-label="Unread" />}
        </button>
      </form>
    </li>
  );
}

function useCloseOnOutside(open: boolean, root: React.RefObject<HTMLDivElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", handler);
    };
  }, [open, root, close]);
}
