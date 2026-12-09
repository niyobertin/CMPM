import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { PortalTopBar, TopBarLogo } from "./portal-top-bar";

type AuthFrameProps = { t: Dictionary; locale: Locale; children: React.ReactNode };

/** Signed-out screens (sign in, new password): app bar with logo and Donate, then a centred card. */
export function AuthFrame({ t, locale, children }: AuthFrameProps) {
  return (
    <div className="min-h-screen bg-ink-50">
      <PortalTopBar t={t} locale={locale} start={<TopBarLogo />} end={<LanguageSwitcher current={locale} label={t.nav.language} compact className="sm:hidden" />} />
      <main id="content" className="px-4 py-10 sm:py-16">
        <div className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-card sm:p-8">{children}</div>
      </main>
    </div>
  );
}
