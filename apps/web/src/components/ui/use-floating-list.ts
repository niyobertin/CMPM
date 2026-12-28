import { useLayoutEffect, type RefObject } from "react";

const GAP = 4;
const EDGE = 8;

type Options = {
  /** Which edge of the button the list lines up with. */
  align?: "start" | "end";
  /** The list is at least as wide as the button. */
  matchWidth?: boolean;
  maxHeight?: number;
};

function place(anchor: HTMLElement, list: HTMLElement, { align = "start", matchWidth, maxHeight = 288 }: Options) {
  const box = anchor.getBoundingClientRect();
  if (matchWidth) list.style.minWidth = `${box.width}px`;
  list.style.maxHeight = "none";
  const wanted = Math.min(list.scrollHeight + 2, maxHeight);
  const below = window.innerHeight - box.bottom - GAP - EDGE;
  const above = box.top - GAP - EDGE;
  const up = below < wanted && above > below;
  const left = align === "end" ? box.right - list.offsetWidth : box.left;
  list.style.top = up ? "auto" : `${box.bottom + GAP}px`;
  list.style.bottom = up ? `${window.innerHeight - box.top + GAP}px` : "auto";
  list.style.left = `${Math.max(EDGE, Math.min(left, document.documentElement.clientWidth - list.offsetWidth - EDGE))}px`;
  list.style.maxHeight = `${Math.min(wanted, up ? above : below)}px`;
}

/**
 * Keeps an open dropdown on screen: it opens upward when there is no room below. The list (marked
 * popover="manual") is drawn in the browser's top layer, so scrolling boxes and windows can't cut it off.
 */
export function useFloatingList(open: boolean, anchor: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, { align, matchWidth, maxHeight }: Options = {}) {
  useLayoutEffect(() => {
    const [button, panel] = [anchor.current, list.current];
    if (!open || !button || !panel) return;
    // Old browsers without popovers still get a fixed list in the right place.
    panel.showPopover?.();
    Object.assign(panel.style, { position: "fixed", inset: "auto", margin: "0" });
    const update = () => place(button, panel, { align, matchWidth, maxHeight });
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, anchor, list, align, matchWidth, maxHeight]);
}
