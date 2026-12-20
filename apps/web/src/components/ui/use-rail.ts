"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const KEY = "cmp-rail";
const desktop = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("cmp-rail", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("cmp-rail", onChange);
  };
}

const readCollapsed = () => localStorage.getItem(KEY) === "collapsed";

/**
 * Sidebar state shared by the staff dashboard and the sponsor app. The desktop choice
 * (wide or icons only) is remembered in this browser; the phone drawer closes on Esc,
 * on a link click and when the screen grows to desktop size.
 */
export function useRail() {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const media = window.matchMedia(desktop);
    const close = () => setDrawerOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.body.style.overflow = "hidden";
    media.addEventListener("change", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      media.removeEventListener("change", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const toggle = () => {
    if (!window.matchMedia(desktop).matches) return setDrawerOpen(!drawerOpen);
    localStorage.setItem(KEY, collapsed ? "expanded" : "collapsed");
    window.dispatchEvent(new Event("cmp-rail"));
  };

  /** Widens the desktop sidebar again (used when a collapsed parent icon is clicked). */
  const expand = () => {
    if (window.matchMedia(desktop).matches && collapsed) {
      localStorage.setItem(KEY, "expanded");
      window.dispatchEvent(new Event("cmp-rail"));
    }
  };

  /** Closes the phone drawer once a link inside the sidebar is followed. */
  const closeOnLink = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest("a")) setDrawerOpen(false);
  };

  const frameProps = { "data-rail": collapsed ? "collapsed" : "expanded", "data-drawer": drawerOpen ? "open" : "closed" };
  return { collapsed, drawerOpen, toggle, expand, closeDrawer: () => setDrawerOpen(false), closeOnLink, frameProps };
}
