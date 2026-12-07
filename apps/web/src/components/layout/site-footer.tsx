import { ArrowUp, Mail, MapPin } from "lucide-react";
import { cacheLife } from "next/cache";
import { footerExplore, footerInvolved, withLabels } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { Container } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { WaveEdge } from "@/components/ui/wave-edge";
import { Logo } from "./logo";

export async function SiteFooter() {
  const t = await getDictionary();
  return (
    <footer className="relative bg-ink-900 text-ink-100">
      <WaveEdge colorClass="text-ink-900" />
      <Container className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-ink-200">{t.footer.mission}</p>
        </div>
        <FooterColumn title={t.footer.explore} links={withLabels(footerExplore, t.nav)} />
        <FooterColumn title={t.footer.involved} links={withLabels(footerInvolved, t.nav)} />
        <div className="space-y-6">
          <ContactColumn title={t.footer.connect} contactLabel={t.nav.contact} />
          <NewsletterBlock t={t.footer} />
        </div>
      </Container>
      <Container className="flex flex-col gap-3 border-t border-white/10 py-5 text-xs text-ink-200 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © <CopyrightYear /> {siteConfig.name}. {t.footer.rights} {siteConfig.charityNote}
        </p>
        <a href="#top" className="inline-flex items-center gap-1 font-semibold hover:text-white">
          {t.footer.backToTop} <ArrowUp className="size-3.5" aria-hidden />
        </a>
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

function ContactColumn({ title, contactLabel }: { title: string; contactLabel: string }) {
  return (
    <div>
      <h2 className="mb-4 text-base font-bold text-white">{title}</h2>
      <ul className="space-y-3 text-sm text-ink-200">
        <li className="flex gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-accent-400" aria-hidden />
          {siteConfig.usOffice}
        </li>
        <li className="flex gap-2">
          <Mail className="mt-0.5 size-4 shrink-0 text-accent-400" aria-hidden />
          <LocalizedLink href="/contact" className="hover:text-white">
            {contactLabel}
          </LocalizedLink>
        </li>
      </ul>
    </div>
  );
}

/** Cached so the year can be computed without making the page dynamic. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
