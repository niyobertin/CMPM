import { Heart, LogIn } from "lucide-react";
import { mainNav, withLabels, withoutEmpty } from "@/config/navigation";
import { getCategoryLinks } from "@/content/programmes";
import { getEmptySections } from "@/content/sections";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getRegion } from "@/lib/region";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { HeaderShell } from "./header-shell";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";
import { RegionSwitch } from "./region-switch";

export async function SiteHeader() {
  const [t, locale, region, categories, empty] = await Promise.all([getDictionary(), getLocale(), getRegion(), getCategoryLinks(), getEmptySections()]);
  const links = withoutEmpty(withLabels(mainNav, t.nav, t.focus, categories), empty);
  const mobileLabels = { open: t.nav.openMenu, close: t.nav.closeMenu, language: t.nav.language };

  return (
    <HeaderShell>
      <Container className="flex h-20 items-center justify-between gap-2 sm:gap-4">
        <Logo />
        <NavLinks links={links} className="hidden xl:flex" />
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language switcher commented out - i18n disabled for simplified UI */}
          {/* <LanguageSwitcher current={locale} label={t.nav.language} className="hidden sm:inline-flex" /> */}
          <RegionSwitch region={region} labels={t.region} className="hidden xl:block" />
          <ButtonLink href="/sponsor/my" size="sm" aria-label={t.nav.signIn}>
            <LogIn className="size-4 sm:hidden" aria-hidden />
            <span className="hidden sm:inline">{t.nav.signIn}</span>
          </ButtonLink>
          <ButtonLink href="/donate" variant="donate" size="sm">
            <Heart className="hidden size-4 sm:block" aria-hidden />
            {t.nav.donate}
          </ButtonLink>
          <MobileNav links={links} locale={locale} labels={mobileLabels} regionSwitch={<RegionSwitch region={region} labels={t.region} tone="inline" />} className="xl:hidden" />
        </div>
      </Container>
    </HeaderShell>
  );
}
