import { Heart } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { AuthShell } from "@/components/layout/auth-shell";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ButtonLink } from "@/components/ui/button";

type AuthFrameProps = { t: Dictionary; locale: Locale; children: React.ReactNode };

/** Signed-out sponsor screens (sign in, sign up, new password): language and Donate stay in reach. */
export function AuthFrame({ t, locale, children }: AuthFrameProps) {
  const actions = (
    <>
      <LanguageSwitcher current={locale} label={t.nav.language} compact />
      <ButtonLink href="/donate" variant="donate" size="sm">
        <Heart className="hidden size-4 sm:block" aria-hidden /> {t.nav.donate}
      </ButtonLink>
    </>
  );
  return (
    <AuthShell homeHref={`/${locale}`} backLabel={t.portal.backToSite} actions={actions}>
      {children}
    </AuthShell>
  );
}
