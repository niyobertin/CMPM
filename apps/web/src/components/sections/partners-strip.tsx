import { Globe, Handshake } from "lucide-react";
import Image from "next/image";
import { getPartners } from "@/content/community";
import type { Partner } from "@/content/types";
import { getDictionary } from "@/i18n/dictionaries";
import { FacebookMark, InstagramMark } from "@/components/ui/brand-icons";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

/** "Our partners": one card per partner with its logo (or photo), name and where to find it online. */
export async function PartnersStrip() {
  const [t, partners] = await Promise.all([getDictionary(), getPartners()]);
  if (partners.length === 0) return null;
  return (
    <Section tone="sand">
      <SectionHeading title={t.partners.title} intro={t.partners.intro} align="center" />
      <Stagger className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {partners.map((partner, index) => (
          <StaggerItem key={`${partner.url}-${index}`}>
            <PartnerCard partner={partner} />
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}

function PartnerCard({ partner }: { partner: Partner }) {
  return (
    <a
      href={partner.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col items-center gap-3 rounded-2xl border border-ink-100 bg-white p-4 text-center shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none sm:gap-4 sm:p-6"
    >
      <PartnerImage partner={partner} />
      <h3 className="font-display text-base leading-tight font-bold text-ink-900 sm:text-2xl">{partner.name}</h3>
      <PartnerLink url={partner.url} />
    </a>
  );
}

/** Logo in grey, coming into colour on hover; a handshake until a logo is uploaded. */
function PartnerImage({ partner }: { partner: Partner }) {
  return (
    <div className="relative h-24 w-full sm:h-40">
      {partner.logo ? (
        <Image src={partner.logo} alt="" fill sizes="(min-width: 1024px) 240px, 45vw" className="object-contain grayscale transition duration-300 group-hover:grayscale-0" />
      ) : (
        <Handshake aria-hidden className="absolute inset-0 m-auto size-12 text-brand-200 sm:size-16" />
      )}
    </div>
  );
}

/** "Instagram", "Facebook" or the website's address, so visitors know where the card leads. */
function PartnerLink({ url }: { url: string }) {
  const { label, icon } = describeLink(url);
  return (
    <span className="mt-auto flex max-w-full items-center gap-1.5 text-sm text-ink-700 group-hover:text-brand-700 sm:text-base">
      {icon}
      <span className="truncate">{label}</span>
    </span>
  );
}

function describeLink(url: string) {
  const host = hostOf(url);
  if (host.endsWith("instagram.com")) return { label: "Instagram", icon: <InstagramMark className="size-4 shrink-0 sm:size-5" /> };
  if (host.endsWith("facebook.com")) return { label: "Facebook", icon: <FacebookMark className="size-4 shrink-0 sm:size-5" /> };
  return { label: host, icon: <Globe className="size-4 shrink-0 sm:size-5" aria-hidden /> };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
