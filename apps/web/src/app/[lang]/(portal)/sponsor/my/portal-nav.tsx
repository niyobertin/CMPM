import Image from "next/image";
import { siteConfig } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { sectionGroups, sectionHref, sectionIcons, type PortalSection } from "./portal-sections";

type PortalNavProps = { active: PortalSection; t: Dictionary["portal"] };

/** Dark sidebar matching the staff dashboard: white logo, grouped links, amber icon on the current page. */
export function PortalNav({ active, t }: PortalNavProps) {
  return (
    <div className="flex h-full flex-col bg-ink-900 text-ink-100">
      <LocalizedLink href="/sponsor/my" className="m-4 flex items-center px-2 py-3">
        <Image src={siteConfig.logoLight} alt={siteConfig.shortName} {...siteConfig.logoSize} className="h-9 w-auto" />
      </LocalizedLink>
      <nav aria-label={t.sidebarTitle} className="flex-1 space-y-6 overflow-y-auto px-4 pb-6">
        {sectionGroups.map((group) => (
          <div key={group.id}>
            <p className="mb-2 px-3 text-caption font-bold tracking-wider text-ink-300 uppercase">{t.groups[group.id]}</p>
            <ul className="space-y-1">
              {group.sections.map((section) => <NavItem key={section} section={section} isActive={section === active} label={t.nav[section]} />)}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

function NavItem({ section, isActive, label }: { section: PortalSection; isActive: boolean; label: string }) {
  const Icon = sectionIcons[section];
  return (
    <li>
      <LocalizedLink href={sectionHref(section)} aria-current={isActive ? "page" : undefined} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-body font-medium transition-colors", isActive ? "bg-white/10 font-semibold text-white" : "text-ink-100 hover:bg-white/5 hover:text-white")}>
        <Icon className={cn("size-5 shrink-0", isActive ? "text-accent-400" : "text-ink-200")} aria-hidden /> {label}
      </LocalizedLink>
    </li>
  );
}
