import Image from "next/image";
import { getPartners } from "@/content/community";
import type { Partner } from "@/content/types";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

export async function PartnersStrip() {
  const [t, partners] = await Promise.all([getDictionary(), getPartners()]);
  if (partners.length === 0) return null;
  return (
    <section className="bg-sand-50 py-12">
      <Container className="flex flex-col items-center gap-8 lg:flex-row">
        <div className="shrink-0 text-center lg:w-56 lg:text-left">
          <h2 className="text-xl font-bold">{t.partners.title}</h2>
          <p className="mt-1 text-sm text-ink-600">{t.partners.intro}</p>
        </div>
        <Stagger className="grid w-full grid-cols-2 items-center gap-6 sm:grid-cols-4">
          {partners.map((partner, index) => (
            <StaggerItem key={`${partner.url}-${index}`}>
              <PartnerLogo partner={partner} />
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  );
}

function PartnerLogo({ partner }: { partner: Partner }) {
  return (
    <a
      href={partner.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-20 items-center justify-center rounded-xl bg-white px-4 shadow-card grayscale transition duration-300 hover:shadow-card-hover hover:grayscale-0"
    >
      {partner.logo ? (
        <Image src={partner.logo} alt={partner.name} width={140} height={64} className="max-h-14 w-auto object-contain" />
      ) : (
        <span className="text-center font-display text-sm font-bold text-brand-800">{partner.name}</span>
      )}
    </a>
  );
}
