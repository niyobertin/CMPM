"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NotificationBell, NotificationItem } from "@/lib/notification-types";
import { timeAgo } from "@/lib/notification-types";
import { cn } from "@/lib/cn";
import { visualsFor } from "./notification-visuals";
import { useLiveNotifications } from "./use-live-notifications";

/** The bell: live unread count, and a panel with All / Unread tabs. Each notification opens the page it is about. */
export function NotificationsBell({ feed }: { feed: NotificationBell }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const root = useRef<HTMLDivElement>(null);
  const { unread, items, markRead, markAllRead } = useLiveNotifications({ endpoint: "/admin/api/notifications", initial: feed });
  useCloseOnOutside(open, root, () => setOpen(false));
  const shown = tab === "unread" ? items.filter((item) => !item.read) : items;
  const label = unread > 0 ? `${unread} unread notification${unread > 1 ? "s" : ""}` : "Notifications";

  return (
    <div ref={root} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="true" aria-label={label} title={label} className="relative rounded-full p-2 text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900">
        <Bell className="size-6" aria-hidden />
        <span className={cn("absolute top-1 right-1 grid place-items-center rounded-full ring-2 ring-white", unread > 0 ? "h-4 min-w-4 bg-danger px-1 text-caption leading-none font-bold text-white" : "size-2.5 bg-brand-500")}>
          {unread > 0 ? (unread > 99 ? "99+" : unread) : null}
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">{unread > 0 ? label : ""}</span>
      {open && <Panel tab={tab} setTab={setTab} items={shown} unread={unread} close={() => setOpen(false)} markRead={markRead} markAllRead={markAllRead} />}
    </div>
  );
}

type PanelProps = { tab: "all" | "unread"; setTab: (tab: "all" | "unread") => void; items: NotificationItem[]; unread: number; close: () => void; markRead: (id: string) => Promise<void>; markAllRead: () => Promise<void> };

function Panel({ tab, setTab, items, unread, close, markRead, markAllRead }: PanelProps) {
  return (
    <div className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card-hover">
      <div className="flex items-center justify-between px-4 pt-3">
        <p className="font-semibold">Notifications</p>
        <Link href="/admin/notifications" onClick={close} className="text-caption font-semibold text-brand-700 hover:underline">View all</Link>
      </div>
      <div role="tablist" aria-label="Show" className="flex gap-1 border-b border-ink-100 px-3 pt-2">
        {(["all", "unread"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("-mb-px border-b-2 px-3 py-2 text-caption font-bold", tab === id ? "border-brand-800 text-brand-900" : "border-transparent text-ink-600 hover:text-ink-900")}>
            {id === "all" ? "All" : `Unread${unread ? ` (${unread})` : ""}`}
          </button>
        ))}
      </div>
      {items.length === 0 ? <p className="px-4 py-8 text-center text-body text-ink-500">{tab === "unread" ? "No unread notifications." : "You're all caught up."}</p> : (
        <ul className="max-h-[60vh] divide-y divide-ink-100 overflow-y-auto">
          {items.map((item) => <Row key={item.id} item={item} markRead={markRead} close={close} />)}
        </ul>
      )}
      <button type="button" disabled={unread === 0} onClick={() => void markAllRead()} className="flex w-full items-center gap-2 border-t border-ink-100 px-4 py-3 text-caption font-semibold text-brand-700 hover:bg-ink-50 disabled:cursor-default disabled:text-ink-400 disabled:hover:bg-transparent">
        <CheckCheck className="size-4" aria-hidden /> Mark all as read
      </button>
    </div>
  );
}

function Row({ item, markRead, close }: { item: NotificationItem; markRead: (id: string) => Promise<void>; close: () => void }) {
  const router = useRouter();
  const { Icon, tone } = visualsFor(item);
  const open = async () => {
    close();
    await markRead(item.id);
    router.push(item.link.startsWith("/admin") ? item.link : "/admin");
  };
  return (
    <li>
      <button type="button" onClick={() => void open()} className={cn("flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-ink-50", !item.read && "bg-brand-50/60")}>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", item.read ? "bg-ink-100 text-ink-500" : tone)}><Icon className="size-4" aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-body", item.read ? "text-ink-700" : "font-semibold text-ink-900")}>{item.title}</span>
          {item.body && <span className="block truncate text-caption text-ink-500">{item.body}</span>}
          <span className="block text-caption text-ink-400">{timeAgo(item.createdAt)}</span>
        </span>
        {!item.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
      </button>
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
