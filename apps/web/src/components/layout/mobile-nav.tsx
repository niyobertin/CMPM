"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { duration, ease } from "@/components/motion/tokens";
import { LanguageSwitcher } from "./language-switcher";
import { isMenu, type NavLink, type NavMenu } from "@/config/navigation";
import { isActivePath } from "./nav-links";

type MobileNavProps = {
  entries: (NavLink | NavMenu)[];
  locale: Locale;
  labels: { open: string; close: string; language: string };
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
                <DrawerLinks entries={entries} pathname={pathname} />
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
        className="fixed inset-y-0 right-0 z-50 flex w-80 max-w-[85vw] flex-col bg-white p-6 shadow-card-hover"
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

/** Every page, with each header group's pages under a small heading (no extra taps on phones). */
function DrawerLinks({ entries, pathname }: { entries: (NavLink | NavMenu)[]; pathname: string }) {
  return (
    <nav aria-label="Mobile" className="-mr-2 flex flex-col gap-1 overflow-y-auto pr-2">
      {entries.map((entry, index) => (
        <motion.div
          key={entry.label}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 + index * 0.04, duration: duration.base, ease: ease.out }}
        >
          {isMenu(entry) ? <DrawerGroup menu={entry} pathname={pathname} /> : <DrawerLink link={entry} pathname={pathname} />}
        </motion.div>
      ))}
    </nav>
  );
}

function DrawerGroup({ menu, pathname }: { menu: NavMenu; pathname: string }) {
  return (
    <div className="py-1">
      <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wider text-ink-500 uppercase">{menu.label}</p>
      {menu.items.map((item) => <DrawerLink key={item.href} link={item} pathname={pathname} nested />)}
    </div>
  );
}

function DrawerLink({ link, pathname, nested }: { link: NavLink; pathname: string; nested?: boolean }) {
  return (
    <LocalizedLink
      href={link.href}
      className={cn(
        "block rounded-lg px-3 font-semibold",
        nested ? "py-2.5 text-base" : "py-3 text-lg",
        isActivePath(pathname, link.href) ? "bg-brand-50 text-brand-700" : "text-ink-900 hover:bg-ink-50",
      )}
    >
      {link.label}
    </LocalizedLink>
  );
}
