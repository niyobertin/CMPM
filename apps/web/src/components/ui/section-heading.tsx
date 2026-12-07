import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion/reveal";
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
        "mb-10 flex flex-col gap-4 sm:mb-12",
        centered ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl", centered && "mx-auto")}>
        {eyebrow && <p className="mb-2 text-sm font-semibold tracking-wider text-brand-700 uppercase">{eyebrow}</p>}
        <h2 className="text-3xl font-extrabold sm:text-4xl">{title}</h2>
        {intro && <p className="mt-3 text-lg text-ink-600">{intro}</p>}
      </div>
      {action && <ActionLink {...action} />}
    </Reveal>
  );
}

function ActionLink({ href, label }: { href: string; label: string }) {
  return (
    <LocalizedLink
      href={href}
      className="group inline-flex shrink-0 items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-800"
    >
      {label}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </LocalizedLink>
  );
}
