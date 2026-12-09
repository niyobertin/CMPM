"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "@/i18n/config";
import type { HeaderNavEntry } from "@/config/navigation";
import { duration, ease } from "@/components/motion/tokens";
import { LanguageSwitcher } from "./language-switcher";
import { DrawerSections } from "./drawer-sections";

type MobileNavProps = {
  entries: HeaderNavEntry[];
  locale: Locale;
  labels: { open: string; close: string; language: string; nav: string };
  className?: string;
};

export function MobileNav({ entries, locale, labels, className }: MobileNavProps) {
  const pathname = usePathname();
  // Remember the path the drawer was opened on; navigating anywhere closes it.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const isOpen = openedOn === pathname;
  const setIsOpen = (open: boolean) => setOpenedOn(open ? pathname : null);
  const isClient = useIsClient();

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
  }, [isOpen]);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={labels.open}
        aria-expanded={isOpen}
        className="inline-flex size-10 items-center justify-center rounded-lg text-ink-900 hover:bg-ink-50"
      >
        <Menu className="size-6" aria-hidden />
      </button>
      {/* Portal to <body>: the header's backdrop blur would otherwise trap this
          fixed drawer inside the 80px header box and make it look see-through. */}
      {isClient &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <Drawer onClose={() => setIsOpen(false)} closeLabel={labels.close}>
                <DrawerSections entries={entries} pathname={pathname} label={labels.nav} />
                <LanguageSwitcher current={locale} label={labels.language} className="mt-8" />
              </Drawer>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}

const noopSubscribe = () => () => {};

/** False during server render and hydration, true afterwards — safe gate for portals. */
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

type DrawerProps = { children: React.ReactNode; onClose: () => void; closeLabel: string };

function Drawer({ children, onClose, closeLabel }: DrawerProps) {
  const transition = { duration: duration.base, ease: ease.out };
  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 bg-ink-950/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        className="fixed inset-y-0 right-0 z-50 flex w-80 max-w-[85vw] flex-col overflow-y-auto bg-white p-6 shadow-card-hover"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={transition}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="mb-6 ml-auto inline-flex size-10 items-center justify-center rounded-lg hover:bg-ink-50"
        >
          <X className="size-6" aria-hidden />
        </button>
        {children}
      </motion.div>
    </>
  );
}
