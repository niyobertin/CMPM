import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { siteConfig } from "@/config/site";
import { inter, jakarta } from "../fonts";
import "../globals.css";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: `%s · ${siteConfig.shortName} admin` },
  robots: { index: false, follow: false },
};

/** Root layout for the staff dashboard (English only; content is edited in all four languages). */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-ink-50 text-body text-ink-900">
        <Suspense fallback={<LoadingScreen />}>{children}</Suspense>
        <Toaster closeLabel="Dismiss" />
      </body>
    </html>
  );
}

function LoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center text-ink-500">
      <Loader2 className="size-6 animate-spin" aria-label="Loading" />
    </div>
  );
}
