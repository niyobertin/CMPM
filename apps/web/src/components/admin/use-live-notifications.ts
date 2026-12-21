"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { NotificationBell, NotificationItem } from "@/lib/notification-types";

type Options = { endpoint: string; initial: NotificationBell };

/**
 * Keeps a bell in step with the server: a live stream (server-sent events) pushes new notifications in
 * well under two seconds; the browser reconnects by itself and the API replays what was missed. If the
 * stream cannot be opened (an old browser, a proxy), the list is refreshed every minute and when the tab wakes.
 */
export function useLiveNotifications({ endpoint, initial }: Options) {
  const [state, setState] = useState<NotificationBell>(initial);
  const [live, setLive] = useState(false);
  const known = useRef(new Set(initial.items.map((item) => item.id)));

  const refresh = useCallback(async () => {
    const response = await fetch(endpoint, { cache: "no-store" }).catch(() => null);
    if (!response?.ok) return;
    const data = (await response.json()) as NotificationBell;
    known.current = new Set(data.items.map((item) => item.id));
    setState(data);
  }, [endpoint]);

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource(`${endpoint}/stream`);
    source.onopen = () => setLive(true);
    source.onerror = () => setLive(false);
    source.addEventListener("notification", (event) => {
      const item = JSON.parse((event as MessageEvent<string>).data) as NotificationItem;
      if (known.current.has(item.id)) return;
      known.current.add(item.id);
      setState((current) => ({ unread: current.unread + (item.read ? 0 : 1), items: [item, ...current.items].slice(0, 15) }));
    });
    return () => source.close();
  }, [endpoint]);

  useEffect(() => {
    const wake = () => document.visibilityState === "visible" && void refresh();
    const timer = setInterval(() => !live && void refresh(), 60_000);
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [live, refresh]);

  const post = useCallback(async (path: string) => {
    await fetch(`${endpoint}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => undefined);
  }, [endpoint]);

  const markRead = useCallback(async (id: string) => {
    setState((current) => ({ unread: Math.max(0, current.unread - (current.items.find((i) => i.id === id && !i.read) ? 1 : 0)), items: current.items.map((i) => (i.id === id ? { ...i, read: true } : i)) }));
    await post(`${id}/read`);
  }, [post]);

  const markAllRead = useCallback(async () => {
    setState((current) => ({ unread: 0, items: current.items.map((i) => ({ ...i, read: true })) }));
    await post("read-all");
  }, [post]);

  return { ...state, live, markRead, markAllRead };
}
