import { ExternalLink, Heart } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { LocalizedLink } from "@/components/ui/localized-link";

type PortalTopBarProps = { t: Dictionary; locale: Locale; start?: React.ReactNode; end?: React.ReactNode };

/**
 * App bar like the staff dashboard's: menu, website link, language, the always-visible Donate button,
 * then whatever the page adds at the end (bell and account menu when signed in).
 * No backdrop blur on purpose: it would trap the fixed phone drawer inside the bar.
 */
export function PortalTopBar({ t, locale, start, end }: PortalTopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-white print:hidden">
      <div className="flex h-20 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        {start}
        <LocalizedLink href="/" className={buttonStyles({ variant: "outline", className: "hidden h-11 rounded-xl border-2 lg:inline-flex" })}>
          <ExternalLink className="size-5" aria-hidden /> {t.portal.backToSite}
        </LocalizedLink>
        <span className="flex-1" />
        <LanguageSwitcher current={locale} label={t.nav.language} compact className="hidden sm:inline-flex" />
        <ButtonLink href="/donate" variant="donate" size="sm">
          <Heart className="hidden size-4 sm:block" aria-hidden /> {t.nav.donate}
        </ButtonLink>
        {end}
      </div>
    </header>
  );
}

/** Signed-out screens show the logo where the menu would be. */
export const TopBarLogo = () => <Logo />;

export function Divider() {
  return <span className="hidden h-8 w-px bg-ink-100 sm:block" aria-hidden />;
}
