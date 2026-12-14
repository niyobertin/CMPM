import { Heart } from "lucide-react";
import { mainNav, withLabels } from "@/config/navigation";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { HeaderShell } from "./header-shell";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";
import { SignInChooser } from "./sign-in-chooser";

export async function SiteHeader() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const links = withLabels(mainNav, t.nav, t.focus);
  const mobileLabels = { open: t.nav.openMenu, close: t.nav.closeMenu, language: t.nav.language };

  return (
    <HeaderShell>
      <Container className="flex h-20 items-center justify-between gap-4">
        <Logo />
        <NavLinks links={links} className="hidden xl:flex" />
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language switcher commented out - i18n disabled for simplified UI */}
          {/* <LanguageSwitcher current={locale} label={t.nav.language} className="hidden sm:inline-flex" /> */}
          <SignInChooser t={t.nav} />
          <ButtonLink href="/donate" variant="donate" size="sm">
            <Heart className="size-4" aria-hidden />
            {t.nav.donate}
          </ButtonLink>
          <MobileNav links={links} locale={locale} labels={mobileLabels} className="xl:hidden" />
        </div>
      </Container>
    </HeaderShell>
  );
}
