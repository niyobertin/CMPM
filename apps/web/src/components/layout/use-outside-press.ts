"use client";

import { useEffect, type RefObject } from "react";

/** Calls `onOutside` when the user presses anywhere outside `ref` while `isActive`. */
export function useOutsidePress(ref: RefObject<HTMLElement | null>, isActive: boolean, onOutside: () => void) {
  useEffect(() => {
    if (!isActive) return;
    function handlePointerDown(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) onOutside();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [ref, isActive, onOutside]);
}
