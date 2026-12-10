import type { Photo } from "@/content/types";
import { ButtonLink, type ButtonVariant } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import type { Trail } from "@/lib/trail";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { HeroBackdrop } from "./hero-backdrop";

export type HeroAction = { href: string; label: string; variant?: ButtonVariant };

type PageHeroProps = {
  title: string;
  intro?: string;
  image: Photo;
  actions?: HeroAction[];
  /** Small line above the title, e.g. a date or category. */
  eyebrow?: string;
  /** "Home › Our Work › …" above the title; build it with `trail()`. */
  breadcrumbs?: Trail;
};

/** Photo banner with a dark overlay under the floating header, used at the top of every inner page. */
export function PageHero({ title, intro, image, actions = [], eyebrow, breadcrumbs }: PageHeroProps) {
  return (
    <section data-hero className="relative isolate -mt-20 overflow-hidden bg-brand-950">
      <HeroBackdrop image={image} />
      <Container className="pt-40 pb-20 sm:pt-48 sm:pb-28">
        <Stagger onMount className="max-w-3xl text-white">
          {breadcrumbs && (
            <StaggerItem>
              <Breadcrumbs tone="light" label={breadcrumbs.label} items={breadcrumbs.items} className="mb-6" />
            </StaggerItem>
          )}
          {eyebrow && (
            <StaggerItem>
              <p className="mb-3 text-sm font-semibold tracking-widest text-accent-400 uppercase">{eyebrow}</p>
            </StaggerItem>
          )}
          <StaggerItem>
            <h1 className="text-4xl font-semibold text-white sm:text-6xl lg:text-7xl">{title}</h1>
          </StaggerItem>
          {intro && (
            <StaggerItem>
              <p className="mt-5 max-w-2xl text-lg text-white/85">{intro}</p>
            </StaggerItem>
          )}
          {actions.length > 0 && (
            <StaggerItem className="mt-8 flex flex-wrap gap-3">
              {actions.map((action) => (
                <ButtonLink key={action.href} href={action.href} variant={action.variant ?? "light"}>
                  {action.label}
                </ButtonLink>
              ))}
            </StaggerItem>
          )}
        </Stagger>
      </Container>
    </section>
  );
}
