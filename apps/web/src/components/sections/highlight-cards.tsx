import { ArrowRight } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

type HighlightKey = keyof Dictionary["home"]["highlights"];

const items: { key: HighlightKey; href: string }[] = [
  { key: "sponsor", href: "/sponsor#children" },
  { key: "evangelism", href: "/programmes" },
  { key: "donate", href: "/donate" },
];

/** Three numbered panels that overlap the bottom of the home hero. */
export function HighlightCards({ t }: { t: Dictionary["home"]["highlights"] }) {
  return (
    <section className="relative z-10 pb-16 sm:pb-24">
      <Container>
        <Stagger className="-mt-32 grid divide-y divide-ink-100 overflow-hidden rounded-3xl border border-ink-100 bg-white sm:-mt-40 md:grid-cols-3 md:divide-x md:divide-y-0">
          {items.map(({ key, href }, index) => (
            <StaggerItem key={key}>
              <HighlightPanel number={index + 1} href={href} copy={t[key]} />
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  );
}

type HighlightPanelProps = { number: number; href: string; copy: { title: string; text: string; cta: string } };

function HighlightPanel({ number, href, copy }: HighlightPanelProps) {
  return (
    <LocalizedLink href={href} className="group flex h-full flex-col p-8 transition-colors hover:bg-sand-50 sm:p-10">
      <span className="font-display text-4xl font-semibold text-brand-400 transition-colors group-hover:text-brand-600">
        {String(number).padStart(2, "0")}.
      </span>
      <h2 className="mt-4 text-2xl font-semibold">{copy.title}</h2>
      <p className="mt-2 leading-relaxed text-ink-600">{copy.text}</p>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-semibold text-ink-900">
        {copy.cta}
        <ArrowRight className="size-4 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </LocalizedLink>
  );
}
