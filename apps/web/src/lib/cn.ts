import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Our own text sizes (globals.css `--text-*`), so they are not mistaken for text colours. */
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["caption", "body", "title", "heading", "metric"] } },
});

/** Joins class names and resolves Tailwind conflicts (last one wins). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
