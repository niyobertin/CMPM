import Link from "next/link";
import { cn } from "@/lib/cn";

export type NewsletterTab = "subscribers" | "sent";

/** Subscribers / Sent newsletters: the tab lives in the address, so refresh and links keep it. */
export function NewsletterTabs({ current, counts, keep = "" }: { current: NewsletterTab; counts: Record<NewsletterTab, number>; keep?: string }) {
  const tabs: { id: NewsletterTab; label: string; href: string }[] = [
    { id: "subscribers", label: "Subscribers", href: `/admin/subscribers${keep ? `?${keep}` : ""}` },
    { id: "sent", label: "Sent newsletters", href: `/admin/subscribers?tab=sent${keep ? `&${keep}` : ""}` },
  ];
  return (
    <nav aria-label="Newsletter" className="mb-5 flex gap-1 border-b border-ink-100">
      {tabs.map((tab) => (
        <Link key={tab.id} href={tab.href} aria-current={tab.id === current ? "page" : undefined}
          className={cn("-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-body font-semibold transition-colors", tab.id === current ? "border-brand-700 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-900")}>
          {tab.label}
          <span className={cn("rounded-full px-2 text-caption", tab.id === current ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-500")}>{counts[tab.id]}</span>
        </Link>
      ))}
    </nav>
  );
}
