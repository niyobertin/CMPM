import Link from "next/link";

export type TrailStep = { label: string; href?: string };

/** Plain "Sponsorship / Children / Name" trail, as in the dashboard designs. */
export function SlashTrail({ steps }: { steps: TrailStep[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-1 text-body text-ink-500">
      {steps.map((step, i) => (
        <span key={step.label}>
          {i > 0 && <span className="px-1.5 text-ink-400">/</span>}
          {step.href ? <Link href={step.href} className="hover:text-brand-700 hover:underline">{step.label}</Link> : <span className={i === steps.length - 1 ? "font-bold text-ink-900" : undefined}>{step.label}</span>}
        </span>
      ))}
    </nav>
  );
}
