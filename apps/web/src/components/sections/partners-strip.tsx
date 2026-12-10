import Image from "next/image";
import { getPartners } from "@/content/community";
import type { Partner } from "@/content/types";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

/** Centred row of partner logos under a small heading, as in the reference. */
export async function PartnersStrip() {
  const [t, partners] = await Promise.all([getDictionary(), getPartners()]);
  return (
    <section className="border-t border-ink-100 bg-white py-14">
      <Container>
        <h2 className="text-center text-xs font-semibold tracking-widest text-ink-600 uppercase">{t.partners.title}</h2>
        <p className="mx-auto mt-2 max-w-md text-center text-sm text-ink-500">{t.partners.intro}</p>
        <Stagger className="mt-8 grid grid-cols-2 items-center gap-6 sm:grid-cols-4">
          {partners.map((partner) => (
            <StaggerItem key={partner.name}>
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
      className="flex h-20 items-center justify-center px-4 opacity-70 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0"
    >
      {partner.logo ? (
        <Image src={partner.logo} alt={partner.name} width={140} height={64} className="max-h-14 w-auto object-contain" />
      ) : (
        <span className="text-center font-display text-base font-semibold text-ink-800">{partner.name}</span>
      )}
    </a>
  );
}
