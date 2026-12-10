import { PackageOpen, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** Picks the picture for what is being browsed (a newspaper for news, a wallet for payments…). */
  icon?: LucideIcon;
  /** A button or link that moves the visitor on, e.g. "Back to Home" or "Clear filters". */
  action?: React.ReactNode;
  /** "card" stands alone; "bare" sits inside a panel or table that already has a frame. */
  variant?: "card" | "bare";
  /** "lg" for a whole page or section, "sm" inside a panel, drawer or table. */
  size?: "lg" | "sm";
  className?: string;
};

/** Friendly "nothing here" block: tinted circle with an icon and sparks, a title, a line of help and an action. */
export function EmptyState({ title, description, icon = PackageOpen, action, variant = "card", size = "lg", className }: EmptyStateProps) {
  const isLarge = size === "lg";
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        isLarge ? "px-6 py-12 sm:py-16" : "px-4 py-8",
        variant === "card" && "rounded-2xl border border-ink-100 bg-white shadow-xs",
        className,
      )}
    >
      <EmptyArt icon={icon} isLarge={isLarge} />
      <Title isLarge={isLarge}>{title}</Title>
      {description && <p className={cn("mt-2 max-w-md text-pretty text-ink-500", isLarge ? "text-title" : "text-body")}>{description}</p>}
      {action && <div className={cn("flex flex-wrap justify-center gap-3", isLarge ? "mt-8" : "mt-5")}>{action}</div>}
    </div>
  );
}

/** A page-level heading when large; plain bold text inside panels so the page outline stays clean. */
function Title({ isLarge, children }: { isLarge: boolean; children: string }) {
  const className = cn("font-display font-extrabold text-balance text-ink-900", isLarge ? "mt-6 text-heading" : "mt-4 text-title");
  return isLarge ? <h2 className={className}>{children}</h2> : <p className={className}>{children}</p>;
}

/** The illustration: icon in a soft orange circle, three sparks above it and three dots around it. */
function EmptyArt({ icon: Icon, isLarge }: { icon: LucideIcon; isLarge: boolean }) {
  return (
    <div aria-hidden className={cn("relative grid shrink-0 place-items-center rounded-full bg-accent-50", isLarge ? "size-28 sm:size-32" : "size-20")}>
      <Icon className={cn("text-ink-900", isLarge ? "size-14 sm:size-16" : "size-10")} strokeWidth={1.5} />
      <span className={cn("absolute left-1/2 flex -translate-x-1/2 items-end gap-2", isLarge ? "top-3" : "top-1.5")}>
        <span className="h-3 w-1 -rotate-45 rounded-full bg-accent-500" />
        <span className="h-4 w-1 rounded-full bg-accent-500" />
        <span className="h-3 w-1 rotate-45 rounded-full bg-accent-500" />
      </span>
      <span className="absolute top-2 -right-4 size-1.5 rounded-full bg-accent-500" />
      <span className="absolute top-1/2 -left-6 size-1.5 rounded-full bg-accent-500" />
      <span className="absolute -right-3 bottom-2 size-1.5 rounded-full bg-accent-500" />
    </div>
  );
}
