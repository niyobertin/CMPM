"use client";

import { motion } from "motion/react";
import { duration, ease, revealViewport } from "./tokens";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** Distance to rise from, in px. Keep ≤ 40. */
  y?: number;
};

/** Fades and rises its children into view once, when scrolled to. */
export function Reveal({ children, className, delay = 0, y = 24 }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={revealViewport}
      transition={{ duration: duration.base, ease: ease.out, delay }}
    >
      {children}
    </motion.div>
  );
}
