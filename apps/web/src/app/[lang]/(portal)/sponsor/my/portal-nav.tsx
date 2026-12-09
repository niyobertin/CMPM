import Image from "next/image";
import { siteConfig } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { rail } from "@/components/ui/rail";
import { sectionGroups, sectionHref, sectionIcons, type PortalSection } from "./portal-sections";

type PortalNavProps = { active: PortalSection; t: Dictionary["portal"]; footer?: React.ReactNode };

/** Dark sidebar matching the staff dashboard: logo, grouped links, amber icon on the current page. Folds to icons. */
export function PortalNav({ active, t, footer }: PortalNavProps) {
  return (
    <div className="flex h-full flex-col text-ink-100">
      <LocalizedLink href="/sponsor/my" aria-label={siteConfig.shortName} className="mx-auto my-4 flex h-14 items-center px-2 lg:group-data-[rail=expanded]/frame:mx-4 max-lg:group-data-[drawer=open]/frame:mx-4">
        <span className={cn("block shrink-0", rail.logo)}>
          <Image src={siteConfig.logoLight} alt="" {...siteConfig.logoSize} className="h-9 w-auto max-w-none" />
        </span>
      </LocalizedLink>
      <nav aria-label={t.sidebarTitle} className={cn("flex-1 space-y-4 overflow-x-hidden overflow-y-auto pb-6", rail.nav)}>
        {sectionGroups.map((group) => (
          <div key={group.id}>
            <p className={cn("mb-2 px-3 text-caption font-bold tracking-wider text-ink-300 uppercase", rail.block)}>{t.groups[group.id]}</p>
            <hr className={cn("mx-3 mb-3 border-white/10", rail.railOnly)} />
            <ul className="space-y-1">
              {group.sections.map((section) => <NavItem key={section} section={section} isActive={section === active} label={t.nav[section]} />)}
            </ul>
          </div>
        ))}
      </nav>
      {footer}
    </div>
  );
}

function NavItem({ section, isActive, label }: { section: PortalSection; isActive: boolean; label: string }) {
  const Icon = sectionIcons[section];
  return (
    <li>
      <LocalizedLink href={sectionHref(section)} aria-label={label} title={label} aria-current={isActive ? "page" : undefined}
        className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-body font-medium transition-colors", rail.item, isActive ? "bg-white/10 font-semibold text-white" : "text-ink-100 hover:bg-white/5 hover:text-white")}>
        <Icon className={cn("size-5 shrink-0", isActive ? "text-accent-400" : "text-ink-200")} aria-hidden />
        <span className={rail.label}>{label}</span>
      </LocalizedLink>
    </li>
  );
}
