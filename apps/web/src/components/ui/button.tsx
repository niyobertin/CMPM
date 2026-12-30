import { cn } from "@/lib/cn";
import { LocalizedLink } from "./localized-link";

const variants = {
  donate: "bg-accent-500 font-bold text-ink-950 shadow-sm hover:bg-accent-400",
  primary: "bg-brand-700 text-white shadow-sm hover:bg-brand-800",
  outline: "border-2 border-brand-700 text-brand-700 hover:bg-brand-50",
  light: "border-2 border-white/90 text-white hover:bg-white hover:text-ink-900",
  ghost: "text-brand-700 hover:bg-brand-50",
} as const;

const sizes = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-6 text-base",
  lg: "h-13 px-8 text-lg",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

type StyleOptions = { variant?: ButtonVariant; size?: ButtonSize; className?: string };

export function buttonStyles({ variant = "primary", size = "md", className }: StyleOptions = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap",
    "transition duration-200 motion-safe:hover:-translate-y-0.5 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60",
    "focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = React.ComponentProps<"button"> & StyleOptions;

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}

type ButtonLinkProps = StyleOptions & { href: string; children: React.ReactNode };

/** A link styled as a button. Internal paths get the locale prefix; URLs open in a new tab. */
export function ButtonLink({ href, variant, size, className, children }: ButtonLinkProps) {
  const classes = buttonStyles({ variant, size, className });
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <LocalizedLink href={href} className={classes}>
      {children}
    </LocalizedLink>
  );
}
