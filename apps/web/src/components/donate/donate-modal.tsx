"use client";

import { Heart, Package } from "lucide-react";
import { useEffect, useState } from "react";
import type { PaymentMethod } from "@cmp/shared/enums";
import type { MomoCountryStatus } from "@cmp/shared/donations/countries";
import type { CampaignOption } from "@/content/donations";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { Modal } from "@/components/ui/modal";
import { DonationWizard } from "./donation-wizard";
import { GiftForm } from "./gift-form";

type Tab = "money" | "gift";

type DonateModalProps = {
  t: Dictionary["donation"];
  gift: Dictionary["gift"];
  methods: PaymentMethod[];
  countries: MomoCountryStatus[];
  campaigns: CampaignOption[];
};

/** Matches /en/donate, /rw/donate?purpose=student… but not /en/donate/receipt/…. */
const donatePath = /^\/(en|fr|sw|rw)\/donate\/?$/;

/**
 * Site-wide donate dialog. Any link to the donate page opens it instead of navigating,
 * starting from that link's ?purpose= / ?frequency= (and #in-kind opens the gift tab).
 * Without JavaScript the links still go to the donate page.
 */
export function DonateModal({ t, gift, methods, countries, campaigns }: DonateModalProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("money");
  const [query, setQuery] = useState(() => new URLSearchParams());
  const [session, setSession] = useState(0);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const link = donateLink(event);
      if (!link) return;
      // Capture phase + stopPropagation keeps Next's <Link> from navigating.
      event.preventDefault();
      event.stopPropagation();
      setQuery(link.searchParams);
      setTab(link.hash === "#in-kind" ? "gift" : "money");
      setSession((count) => count + 1);
      setOpen(true);
    };
    window.addEventListener("click", handleClick, true);
    return () => window.removeEventListener("click", handleClick, true);
  }, []);

  return (
    <Modal open={open} onClose={() => setOpen(false)} title={t.formTitle} description={tab === "money" ? t.formIntro : gift.intro} size="lg">
      <TabSwitch tab={tab} setTab={setTab} labels={{ money: t.giveMoney, gift: t.giveGift }} />
      {tab === "money" ? (
        <DonationWizard key={session} t={t} methods={methods} countries={countries} campaigns={campaigns} query={query} bare />
      ) : (
        <GiftForm key={session} t={gift} labels={t} bare />
      )}
    </Modal>
  );
}

function donateLink(event: MouseEvent): URL | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.("a");
  if (!anchor || anchor.target === "_blank") return null;
  const url = new URL(anchor.href, window.location.href);
  return url.origin === window.location.origin && donatePath.test(url.pathname) ? url : null;
}

type TabSwitchProps = { tab: Tab; setTab: (tab: Tab) => void; labels: Record<Tab, string> };

const tabIcons = { money: Heart, gift: Package };

/** Two large toggles: give money, or offer a gift of items. */
function TabSwitch({ tab, setTab, labels }: TabSwitchProps) {
  return (
    <div role="tablist" className="mb-8 grid grid-cols-2 gap-2 rounded-2xl bg-sand-100 p-1.5">
      {(Object.keys(tabIcons) as Tab[]).map((key) => {
        const Icon = tabIcons[key];
        const isActive = tab === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => setTab(key)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition",
              isActive ? "bg-white text-ink-900 shadow-card" : "text-ink-600 hover:text-ink-900",
            )}
          >
            <Icon className={cn("size-5", isActive ? "text-accent-600" : "text-ink-400")} aria-hidden />
            {labels[key]}
          </button>
        );
      })}
    </div>
  );
}
