import type { Metadata } from "next";
import { regions } from "@cmp/shared/region";
import { siteConfig } from "@/config/site";
import { getBrand } from "@/lib/region";
import { intlLocales, siteLocales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { DonateModalHost } from "@/components/donate/donate-modal-host";
import { Suspense } from "react";
import { MotionProvider } from "@/components/motion/motion-provider";
import { fontVariables } from "../../fonts";
import "../../globals.css";
import { Toaster } from "@/components/ui/toaster";

/** Every region in every site language is built ahead of time, so neither version waits on a server. */
export function generateStaticParams() {
  return regions.flatMap((region) => siteLocales.map((lang) => ({ region, lang })));
}

export async function generateMetadata(): Promise<Metadata> {
  const [t, brand] = await Promise.all([getDictionary(), getBrand()]);
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: t.meta.title, template: `%s · ${brand.shortName}` },
    description: t.meta.description,
    openGraph: { siteName: brand.name, type: "website", locale: intlLocales[await getLocale()].replace("-", "_"), images: ["/images/ministry/img_2412.jpg"] },
    twitter: { card: "summary_large_image" },
    alternates: { languages: Object.fromEntries(siteLocales.map((l) => [l, `/${l}`])) },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[region]/[lang]">) {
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
        {/* Each route group adds its own frame: (site) the public header and footer, (portal) the sponsor app. */}
        <MotionProvider>
          {children}
          <Suspense fallback={null}>
            <DonateModalHost />
          </Suspense>
          <Toaster closeLabel={t.common.dismiss} />
        </MotionProvider>
      </body>
    </html>
  );
}
