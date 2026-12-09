import { Heart } from "lucide-react";
import { getHeaderNav } from "@/config/navigation";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { HeaderNav } from "./header-nav";
import { HeaderShell } from "./header-shell";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";

export async function SiteHeader() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const entries = getHeaderNav(t);
  const mobileLabels = { open: t.nav.openMenu, close: t.nav.closeMenu, language: t.nav.language, nav: t.nav.mainMenu };

  return (
    <HeaderShell>
      <Container className="flex h-20 items-center justify-between gap-3">
        <Logo />
        <HeaderNav entries={entries} label={t.nav.mainMenu} className="hidden xl:flex" />
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher current={locale} label={t.nav.language} compact className="hidden sm:inline-flex" />
          <ButtonLink href="/donate" variant="donate" size="sm">
            {/* Icon from sm up: on 360px phones the longer Swahili/Kinyarwanda labels need the room. */}
            <Heart className="hidden size-4 sm:block" aria-hidden />
            {t.nav.donate}
          </ButtonLink>
          <MobileNav entries={entries} locale={locale} labels={mobileLabels} className="xl:hidden" />
        </div>
      </Container>
    </HeaderShell>
  );
}
