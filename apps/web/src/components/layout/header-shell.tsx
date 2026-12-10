"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Sticky header frame. On pages that open with a hero photo it starts transparent
 * (the `over-hero:` variant in globals.css), then turns white with a shadow once the page scrolls.
 */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setIsScrolled(y > 8));

  return (
    <header
      data-scrolled={isScrolled ? "" : undefined}
      className={cn(
        "sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 print:hidden",
        isScrolled ? "bg-white/95 shadow-card backdrop-blur-md" : "bg-white over-hero:bg-transparent",
      )}
    >
      {children}
    </header>
  );
}
