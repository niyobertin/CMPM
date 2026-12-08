import { ExternalLink } from "lucide-react";
import { roleLabels } from "@cmp/shared/permissions";
import type { StaffUser } from "@/auth/session";
import { buttonStyles } from "@/components/ui/button";
import type { NotificationFeed } from "@/cms/letters-store";
import { MenuButton } from "./menu-button";
import { NotificationsBell } from "./notifications-bell";
import { SearchBox } from "./search-box";
import { UserMenu } from "./user-menu";

/** Sticky dashboard header: menu, search, website link, notifications and account. */
export function TopBar({ user, notifications }: { user: StaffUser; notifications: NotificationFeed | null }) {
  return (
    <header className="sticky top-0 z-20 border-b border-ink-100 bg-white/95 backdrop-blur">
      <div className="flex h-20 items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <MenuButton />
        <div className="hidden flex-1 md:block">
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <a href="/en" target="_blank" className={buttonStyles({ variant: "outline", size: "md", className: "hidden h-11 rounded-xl border-2 lg:inline-flex" })}>
            <ExternalLink className="size-5" aria-hidden /> View website
          </a>
          <Divider />
          {notifications && <NotificationsBell feed={notifications} />}
          <Divider />
          <UserMenu name={user.name} email={user.email} roleLabel={roleLabels[user.role]} />
        </div>
      </div>
    </header>
  );
}

function Divider() {
  return <span className="hidden h-8 w-px bg-ink-100 sm:block" aria-hidden />;
}
