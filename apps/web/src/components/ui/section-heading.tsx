import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion/reveal";
import { spacing } from "@/lib/spacing";
import { LocalizedLink } from "./localized-link";

type SectionHeadingProps = {
  title: string;
  eyebrow?: string;
  intro?: string;
  align?: "left" | "center";
  /** Optional "View all →" style link shown on the right. */
  action?: { href: string; label: string };
  className?: string;
};

export function SectionHeading({ title, eyebrow, intro, align = "left", action, className }: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <Reveal
      className={cn(
        spacing.sectionHeadingMargin,
        "flex flex-col",
        spacing.sectionHeadingGap,
        centered ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("flex max-w-2xl flex-col", spacing.sectionHeadingGap, centered && "mx-auto items-center")}>
        {eyebrow && <p className="text-xs font-semibold tracking-widest text-brand-700 uppercase">{eyebrow}</p>}
        <h2 className="text-3xl font-semibold sm:text-5xl">{title}</h2>
        {intro && <p className="text-lg text-ink-600">{intro}</p>}
      </div>
      {action && <ActionLink {...action} />}
    </Reveal>
  );
}

function ActionLink({ href, label }: { href: string; label: string }) {
  return (
    <LocalizedLink
      href={href}
      className={cn("group inline-flex shrink-0 items-center font-semibold text-brand-700 hover:text-brand-800", spacing.inlineGap)}
    >
      {label}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </LocalizedLink>
  );
}
