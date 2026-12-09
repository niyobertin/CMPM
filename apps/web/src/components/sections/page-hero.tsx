import type { Photo } from "@/content/types";
import type { Trail } from "@/lib/trail";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ButtonLink, type ButtonVariant } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { HeroBackdrop } from "./hero-backdrop";

export type HeroAction = { href: string; label: string; variant?: ButtonVariant };

type PageHeroProps = {
  title: string;
  intro?: string;
  image: Photo;
  actions?: HeroAction[];
  /** Small line above the title, e.g. a date or category. */
  eyebrow?: string;
  /** Colour of the section right below, so the curved edge blends in. Default white. */
  edgeColorClass?: string;
  /** "Home › Our Work › …" above the title; build it with `trail()`. */
  breadcrumbs?: Trail;
};

/** Photo banner with a dark overlay and curved bottom edge, used at the top of every inner page. */
export function PageHero({ title, intro, image, actions = [], eyebrow, edgeColorClass, breadcrumbs }: PageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden bg-black">
      <HeroBackdrop image={image} edgeColorClass={edgeColorClass} />
      <Container className="pt-12 pb-24 sm:pt-20 sm:pb-36">
        <Stagger onMount className="max-w-2xl text-white">
          {breadcrumbs && (
            <StaggerItem>
              <Breadcrumbs tone="light" label={breadcrumbs.label} items={breadcrumbs.items} className="mb-6" />
            </StaggerItem>
          )}
          {eyebrow && (
            <StaggerItem>
              <p className="mb-3 text-sm font-semibold tracking-wider text-accent-400 uppercase">{eyebrow}</p>
            </StaggerItem>
          )}
          <StaggerItem>
            <h1 className="text-4xl font-extrabold text-white sm:text-5xl lg:text-6xl">{title}</h1>
          </StaggerItem>
          {intro && (
            <StaggerItem>
              <p className="mt-4 text-lg text-ink-100 sm:text-xl">{intro}</p>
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
