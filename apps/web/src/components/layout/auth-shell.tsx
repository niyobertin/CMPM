import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { siteConfig } from "@/config/site";

type AuthShellProps = {
  /** Where "Back to website" and the logo lead (e.g. "/en"). */
  homeHref: string;
  backLabel: string;
  /** Right side of the bar: language picker, Donate button… */
  actions?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Sign-in screens (sponsors and staff): a quiet bar with the logo and a way back to the website,
 * then one centred card on the off-white page.
 */
export function AuthShell({ homeHref, backLabel, actions, children }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-sand-50">
      <header className="mx-auto flex h-20 w-full max-w-7xl shrink-0 items-center gap-4 px-4 sm:gap-6 sm:px-6 lg:px-8 print:hidden">
        <a href={homeHref} aria-label={siteConfig.name} className="shrink-0">
          <Image src={siteConfig.logo} alt={siteConfig.shortName} {...siteConfig.logoSize} priority className="h-9 w-auto sm:h-11" />
        </a>
        <span className="hidden h-8 w-px bg-ink-200 sm:block" aria-hidden />
        <a href={homeHref} className="hidden items-center gap-2 font-semibold text-brand-700 transition-colors hover:text-brand-800 sm:inline-flex">
          <ArrowLeft className="size-4" aria-hidden /> {backLabel}
        </a>
        <span className="flex-1" />
        {actions}
      </header>
      <main id="content" className="flex flex-1 flex-col px-4 py-6 sm:py-10">
        <div className="m-auto w-full max-w-lg rounded-3xl border border-ink-100 bg-white p-6 shadow-card sm:p-8">{children}</div>
      </main>
    </div>
  );
}
