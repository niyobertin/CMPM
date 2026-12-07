import { cn } from "@/lib/cn";

const placements = {
  /** Above the parent's top edge, over the previous section's bottom padding (≥ 48px). Used by the footer. */
  above: "bottom-full",
  /** Inside the parent, along its bottom edge — the curve "cuts" into it. Used by heroes. */
  bottom: "bottom-0 translate-y-px",
} as const;

type WaveEdgeProps = {
  /**
   * Text-colour class used as the wave fill, e.g. "text-white".
   * `above`: the colour of the section the wave belongs to.
   * `bottom`: the colour of the section that comes next.
   */
  colorClass: string;
  placement?: keyof typeof placements;
  className?: string;
};

/** Soft double curve for section edges. The parent must be `relative`. */
export function WaveEdge({ colorClass, placement = "above", className }: WaveEdgeProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute left-0 h-8 w-full sm:h-12", placements[placement], colorClass, className)}
    >
      <path fill="currentColor" fillOpacity="0.35" d="M0 48C180 16 360 8 600 32s480 48 840-8v56H0z" />
      <path fill="currentColor" d="M0 56c240-40 480-40 720-8s480 40 720 0v32H0z" />
    </svg>
  );
}
