"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/cn";

/** Sticky header frame that gains a shadow and blur once the page scrolls. */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setIsScrolled(y > 8));

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 print:hidden",
        isScrolled ? "bg-white/90 shadow-card backdrop-blur-md" : "bg-white",
      )}
    >
      {children}
    </header>
  );
}
