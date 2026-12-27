"use client";

import { IDLE_MINUTES } from "@cmp/shared/session";
import { startTransition, useEffect } from "react";

type IdleLogoutProps = {
  /** Shared by every tab of the same sign-in, so working in one keeps the others open. */
  storageKey: string;
  signOut: () => Promise<void>;
  /** Tells the server the person is still here (reading or typing sends nothing by itself). */
  ping: () => Promise<void>;
};

const activity = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
const PING_MS = 60_000;

/** Signs out after IDLE_MINUTES without any activity, including after the computer was asleep. */
export function IdleLogout({ storageKey, signOut, ping }: IdleLogoutProps) {
  useEffect(() => {
    let pinged = Date.now();
    let leaving = false;
    const idle = () => Date.now() - Number(localStorage.getItem(storageKey)) >= IDLE_MINUTES * 60_000;
    const leave = () => {
      if (leaving) return;
      leaving = true;
      startTransition(signOut);
    };
    const check = () => {
      if (idle()) leave();
    };
    const active = () => {
      // Waking up after too long must not count as activity.
      if (leaving || idle()) return leave();
      localStorage.setItem(storageKey, String(Date.now()));
      if (Date.now() - pinged < PING_MS) return;
      pinged = Date.now();
      startTransition(ping);
    };
    localStorage.setItem(storageKey, String(Date.now()));
    activity.forEach((type) => window.addEventListener(type, active, { passive: true, capture: true }));
    const timer = setInterval(check, 10_000);
    return () => {
      clearInterval(timer);
      activity.forEach((type) => window.removeEventListener(type, active, { capture: true }));
    };
  }, [storageKey, signOut, ping]);
  return null;
}
