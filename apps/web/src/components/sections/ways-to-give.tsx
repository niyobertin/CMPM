import { GraduationCap, Heart, Package } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** Compact band with the three main ways to give (matches the home mockup). */
export async function WaysToGive() {
  const t = await getDictionary();
  return (
    <section className="border-y border-ink-100 bg-white py-12">
      <Container>
        <Reveal className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-md">
            <h2 className="text-3xl font-extrabold">{t.give.title}</h2>
            <p className="mt-2 text-ink-600">{t.give.intro}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:min-w-xl">
            <ButtonLink href="/donate" variant="donate" size="lg">
              <Heart className="size-5" aria-hidden /> {t.give.donate}
            </ButtonLink>
            <ButtonLink href="/sponsor" variant="outline" size="lg">
              <GraduationCap className="size-5" aria-hidden /> {t.give.sponsor}
            </ButtonLink>
            <ButtonLink href="/donate#in-kind" variant="outline" size="lg">
              <Package className="size-5" aria-hidden /> {t.give.inKind}
            </ButtonLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
