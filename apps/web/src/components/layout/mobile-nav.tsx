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
import { isActivePath } from "@/lib/nav";
import type { NavLink } from "@/config/navigation";
import { LanguageSwitcher } from "./language-switcher";

type MobileNavProps = {
  links: NavLink[];
  locale: Locale;
  labels: { open: string; close: string; language: string };
  /** The region selector, shown under the links. */
  regionSwitch?: React.ReactNode;
  className?: string;
};

export function MobileNav({ links, locale, labels, regionSwitch, className }: MobileNavProps) {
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
        className="inline-flex size-10 items-center justify-center rounded-lg text-ink-900 hover:bg-ink-50 over-hero:text-white over-hero:hover:bg-white/10"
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
                <DrawerLinks links={links} pathname={pathname} />
                <LanguageSwitcher current={locale} label={labels.language} className="mt-8" />
                {regionSwitch && <div className="mt-6 border-t border-ink-100 pt-4">{regionSwitch}</div>}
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

function DrawerLinks({ links, pathname }: { links: NavLink[]; pathname: string }) {
  return (
    <nav aria-label="Mobile" className="flex flex-col gap-1">
      {links.map((link, index) => (
        <motion.div
          key={link.href}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 + index * 0.04, duration: duration.base, ease: ease.out }}
        >
          <LocalizedLink
            href={link.href}
            className={cn(
              "block rounded-lg px-3 py-3 text-lg font-semibold",
              isActivePath(pathname, link.href) ? "bg-brand-50 text-brand-700" : "text-ink-900 hover:bg-ink-50",
            )}
          >
            {link.label}
          </LocalizedLink>
          {link.children && (
            <div className="mt-1 mb-2 ml-3 space-y-0.5 border-l border-ink-100 pl-3">
              {link.children.map((child) => (
                <LocalizedLink
                  key={child.href}
                  href={child.href}
                  className={cn(
                    "block rounded-md px-3 py-2 text-sm font-medium",
                    isActivePath(pathname, child.href, child.exact) ? "text-brand-700" : "text-ink-600 hover:bg-sand-50 hover:text-brand-700",
                  )}
                >
                  {child.label}
                </LocalizedLink>
              ))}
            </div>
          )}
        </motion.div>
      ))}
    </nav>
  );
}
