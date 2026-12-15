import { ArrowUp, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cacheLife } from "next/cache";
import { getSettings } from "@/cms/store";
import type { ContactSettings, SocialSettings } from "@cmp/shared/settings";
import { footerExplore, footerInvolved, withLabels } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getBrand } from "@/lib/region";
import { legalDocuments } from "@/content/legal";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { Container } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Reveal } from "@/components/motion/reveal";
import { Logo } from "./logo";
import { RegionSwitch } from "./region-switch";
import { SignInLinks } from "./sign-in-links";

/** Navy footer: brand, two link columns, contact with the newsletter form under it, and a copyright bar. */
export async function SiteFooter() {
  const [t, contact, social, brand] = await Promise.all([getDictionary(), getSettings("contact"), getSettings("social"), getBrand()]);
  return (
    <footer className="bg-brand-900 text-brand-50 print:hidden">
      <Container className="grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-3">
          <Logo tone="light" />
          <p className="max-w-xs text-sm leading-relaxed">{t.footer.mission}</p>
          <p className="max-w-xs border-l-2 border-accent-500 pl-3 text-sm leading-relaxed text-brand-100 italic">
            {t.home.scriptureText}
            <span className="mt-1 block text-xs font-semibold tracking-wide text-brand-200 not-italic uppercase">{t.home.scriptureRef}</span>
          </p>
          <SocialLinks title={t.footer.followUs} social={social} />
        </div>
        <FooterColumn title={t.footer.explore} links={withLabels(footerExplore, t.nav)} className="lg:col-span-2" />
        <FooterColumn title={t.footer.involved} links={withLabels(footerInvolved, t.nav)} className="lg:col-span-2" />
        <div className="space-y-10 lg:col-span-5">
          <ContactColumn title={t.footer.connect} contactLabel={t.nav.contact} contact={contact} />
          <NewsletterBlock t={t.footer} />
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-3 py-6 text-xs text-brand-100 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {brand.name}. {t.footer.rights} {siteConfig.charityNote}
          </p>
          <p>
            {t.footer.developedBy}{" "}
            <a href="https://exceledgecpa.com/" target="_blank" rel="noopener noreferrer" className="font-semibold text-white hover:text-accent-400">
              Excel Edge CPA
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <LegalLinks searchLabel={t.pages.search.title} />
            <RegionSwitch region={brand.region} labels={t.region} tone="dark" />
            <SignInLinks t={t.footer} />
            <a href="#top" className="inline-flex items-center gap-1 font-semibold text-white hover:text-accent-400">
              {t.footer.backToTop} <ArrowUp className="size-3.5" aria-hidden />
            </a>
          </div>
        </Container>
      </div>
    </footer>
  );
}

const legalLinks = [
  { href: "/privacy", label: legalDocuments.privacy.title },
  { href: "/terms", label: legalDocuments.terms.title },
  { href: "/refund-policy", label: legalDocuments.refunds.title },
];

/** Privacy, terms and refund policy: payment providers expect them to be one click from every page. */
function LegalLinks({ searchLabel }: { searchLabel: string }) {
  return (
    <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {[{ href: "/search", label: searchLabel }, ...legalLinks].map((link) => (
        <LocalizedLink key={link.href} href={link.href} className="font-semibold hover:text-white">
          {link.label}
        </LocalizedLink>
      ))}
    </nav>
  );
}

/** Compact newsletter sign-up that sits under the contact details. */
function NewsletterBlock({ t }: { t: Dictionary["footer"] }) {
  return (
    <Reveal className="max-w-md">
      <h2 className="text-lg font-semibold text-white">{t.newsletterTitle}</h2>
      <p className="mt-2 mb-4 line-clamp-2 text-sm leading-relaxed text-brand-100">{t.newsletterText}</p>
      <NewsletterForm labels={t} />
    </Reveal>
  );
}

type FooterLink = { href: string; label: string };

function FooterColumn({ title, links, className }: { title: string; links: FooterLink[]; className?: string }) {
  return (
    <div className={className}>
      <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
      <ul className="space-y-2.5 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <LocalizedLink href={link.href} className="transition-colors hover:text-accent-400">
              {link.label}
            </LocalizedLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

type ContactColumnProps = { title: string; contactLabel: string; contact: ContactSettings };

function ContactColumn({ title, contactLabel, contact }: ContactColumnProps) {
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
      <ul className="space-y-3 text-sm">
        {contact.usOffice && <ContactItem icon={MapPin}>{contact.usOffice}</ContactItem>}
        {contact.rwandaOffice && <ContactItem icon={MapPin}>{contact.rwandaOffice}</ContactItem>}
        {contact.phone && (
          <ContactItem icon={Phone}>
            <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-accent-400">
              {contact.phone}
            </a>
          </ContactItem>
        )}
        <ContactItem icon={Mail}>
          {contact.email ? (
            <a href={`mailto:${contact.email}`} className="break-all hover:text-accent-400">
              {contact.email}
            </a>
          ) : (
            <LocalizedLink href="/contact" className="hover:text-accent-400">
              {contactLabel}
            </LocalizedLink>
          )}
        </ContactItem>
      </ul>
    </div>
  );
}

function ContactItem({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-accent-400" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

const socialNames: Record<keyof SocialSettings, string> = {
  facebook: "Facebook",
  youtube: "YouTube",
  instagram: "Instagram",
  x: "X",
};

/** Links set in admin Settings; hidden when none are set. */
function SocialLinks({ title, social }: { title: string; social: SocialSettings }) {
  const links = (Object.keys(socialNames) as (keyof SocialSettings)[]).filter((key) => social[key]);
  if (links.length === 0) return null;
  return (
    <nav aria-label={title}>
      <ul className="flex flex-wrap gap-2 text-sm">
        {links.map((key) => (
          <li key={key}>
            <a
              href={social[key]}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-full border border-white/20 px-3 py-1 transition-colors hover:border-accent-400 hover:text-accent-400"
            >
              {socialNames[key]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Cached so the year can be computed without making the page dynamic. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
