import { ArrowUp, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cacheLife } from "next/cache";
import { getSettings } from "@/cms/store";
import type { ContactSettings, SocialSettings } from "@cmp/shared/settings";
import { footerExplore, footerInvolved, withLabels } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { Container } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { WaveEdge } from "@/components/ui/wave-edge";
import { Logo } from "./logo";
import { SignInLinks } from "./sign-in-links";

export async function SiteFooter() {
  const [t, contact, social] = await Promise.all([getDictionary(), getSettings("contact"), getSettings("social")]);
  return (
    <footer className="relative bg-ink-900 text-ink-100 print:hidden">
      <WaveEdge colorClass="text-ink-900" />
      <Container className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="max-w-xs text-sm leading-relaxed text-ink-200">{t.footer.mission}</p>
        </div>
        <FooterColumn title={t.footer.explore} links={withLabels(footerExplore, t.nav)} />
        <FooterColumn title={t.footer.involved} links={withLabels(footerInvolved, t.nav)} />
        <div className="space-y-6">
          <ContactColumn title={t.footer.connect} contactLabel={t.nav.contact} contact={contact} />
          <SocialLinks title={t.footer.followUs} social={social} />
          <NewsletterBlock t={t.footer} />
        </div>
      </Container>
      <Container className="flex flex-col gap-3 border-t border-white/10 py-5 text-xs text-ink-200 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © <CopyrightYear /> {siteConfig.name}. {t.footer.rights} {siteConfig.charityNote}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SignInLinks t={t.footer} />
          <a href="#top" className="inline-flex items-center gap-1 font-semibold hover:text-white">
            {t.footer.backToTop} <ArrowUp className="size-3.5" aria-hidden />
          </a>
        </div>
      </Container>
    </footer>
  );
}

/** Newsletter sign-up, shown under the contact details. */
function NewsletterBlock({ t }: { t: Dictionary["footer"] }) {
  return (
    <div>
      <h2 className="mb-1 text-base font-bold text-white">{t.newsletterTitle}</h2>
      <p className="mb-3 line-clamp-2 text-sm text-ink-200">{t.newsletterText}</p>
      <NewsletterForm labels={t} />
    </div>
  );
}

type FooterLink = { href: string; label: string };

function FooterColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <h2 className="mb-4 text-base font-bold text-white">{title}</h2>
      <ul className="space-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <LocalizedLink href={link.href} className="text-ink-200 transition-colors hover:text-white">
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
      <h2 className="mb-4 text-base font-bold text-white">{title}</h2>
      <ul className="space-y-3 text-sm text-ink-200">
        {contact.usOffice && <ContactItem icon={MapPin}>{contact.usOffice}</ContactItem>}
        {contact.rwandaOffice && <ContactItem icon={MapPin}>{contact.rwandaOffice}</ContactItem>}
        {contact.phone && (
          <ContactItem icon={Phone}>
            <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-white">
              {contact.phone}
            </a>
          </ContactItem>
        )}
        <ContactItem icon={Mail}>
          {contact.email ? (
            <a href={`mailto:${contact.email}`} className="break-all hover:text-white">
              {contact.email}
            </a>
          ) : (
            <LocalizedLink href="/contact" className="hover:text-white">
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
      <h2 className="mb-2 text-base font-bold text-white">{title}</h2>
      <ul className="flex flex-wrap gap-2 text-sm">
        {links.map((key) => (
          <li key={key}>
            <a
              href={social[key]}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-full border border-white/20 px-3 py-1 text-ink-100 transition-colors hover:border-white hover:text-white"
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
