"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type CountUpProps = {
  value: number;
  /** BCP 47 locale for number formatting, e.g. "fr-FR". */
  locale: string;
  suffix?: string;
};

/** Counts from 0 to `value` when it scrolls into view. */
export function CountUp({ value, locale, suffix = "" }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const prefersReduced = useReducedMotion();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!isInView || prefersReduced) return;
    const controls = animate(0, value, { duration: 1.6, ease: "easeOut", onUpdate: setCurrent });
    return () => controls.stop();
  }, [isInView, prefersReduced, value]);

  const shown = prefersReduced ? value : current;
  const formatted = new Intl.NumberFormat(locale).format(Math.round(shown));
  return (
    <span ref={ref} className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}
