import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";

type BoxProps = { children: React.ReactNode; className?: string };

/** Centred page-width wrapper with responsive side gutters. */
export function Container({ children, className }: BoxProps) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

const tones = {
  /** The off-white page background shows through, as in the reference. */
  page: "",
  white: "bg-white",
  sand: "bg-sand-50",
  sky: "bg-sky-50",
  ink: "bg-ink-900 text-ink-100",
} as const;

type SectionProps = BoxProps & { tone?: keyof typeof tones; id?: string };

/** A full-width page band with standard vertical rhythm. */
export function Section({ children, className, tone = "page", id }: SectionProps) {
  return (
    <section id={id} className={cn(spacing.sectionY, tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}
