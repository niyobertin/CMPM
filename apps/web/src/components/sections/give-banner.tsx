import { Heart } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";

/** Green call-to-give strip that closes the impact band, as in the reference. */
export function GiveBanner({ t }: { t: Dictionary["home"] }) {
  return (
    <Reveal className="mt-16 flex flex-col gap-6 rounded-2xl bg-brand-700 p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold text-white sm:text-4xl">{t.giveTitle}</h2>
        <p className="mt-3 text-lg text-brand-50">{t.giveText}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <ButtonLink href="/donate" variant="donate" size="lg">
          <Heart className="size-5" aria-hidden />
          {t.heroPrimary}
        </ButtonLink>
        <ButtonLink href="/sponsor#children" variant="light" size="lg">
          {t.sponsorCta}
        </ButtonLink>
      </div>
    </Reveal>
  );
}
