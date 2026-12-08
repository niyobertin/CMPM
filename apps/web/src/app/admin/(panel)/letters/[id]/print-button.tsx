"use client";

import { buttonStyles } from "@/components/ui/button";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return <button type="button" onClick={() => window.print()} className={buttonStyles({ variant: "outline", size: "sm", className: "w-full" })}>{children}</button>;
}
