import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { intlLocales, locales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { BreadcrumbBar } from "@/components/layout/breadcrumb-trail";
import { DonateModalHost } from "@/components/donate/donate-modal-host";
import { Suspense } from "react";
import { MotionProvider } from "@/components/motion/motion-provider";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: t.meta.title, template: `%s · ${siteConfig.shortName}` },
    description: t.meta.description,
    openGraph: { siteName: siteConfig.name, type: "website", locale: intlLocales[await getLocale()].replace("-", "_"), images: ["/images/ministry/img_2412.jpg"] },
    twitter: { card: "summary_large_image" },
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <html lang={locale} id="top" className={fontVariables}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#content"
          className="sr-only z-50 rounded-lg bg-brand-700 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          {t.nav.skipToContent}
        </a>
        <MotionProvider>
          <SiteHeader />
          <main id="content" className="flex-1">
            <BreadcrumbBar />
            {children}
          </main>
          <SiteFooter />
          <Suspense fallback={null}>
            <DonateModalHost />
          </Suspense>
        </MotionProvider>
      </body>
    </html>
  );
}
