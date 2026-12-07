"use client";

import { motion, type Variants } from "motion/react";
import { duration, ease, revealViewport, stagger } from "./tokens";

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: stagger } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.out } },
};

type StaggerProps = {
  children: React.ReactNode;
  className?: string;
  /** Animate on mount instead of on scroll (use for hero content). */
  onMount?: boolean;
};

/** Reveals its `StaggerItem` children one after another. */
export function Stagger({ children, className, onMount = false }: StaggerProps) {
  const trigger = onMount ? { animate: "visible" } : { whileInView: "visible", viewport: revealViewport };
  return (
    <motion.div className={className} variants={container} initial="hidden" {...trigger}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={item}>
      {children}
    </motion.div>
  );
}
