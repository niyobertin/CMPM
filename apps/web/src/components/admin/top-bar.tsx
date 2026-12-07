import { Bell, ExternalLink } from "lucide-react";
import Link from "next/link";
import { roleLabels } from "@cmp/shared/permissions";
import type { StaffUser } from "@/auth/session";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { MenuButton } from "./menu-button";
import { SearchBox } from "./search-box";
import { UserMenu } from "./user-menu";

/** Sticky dashboard header: menu, search, website link, notifications and account. */
export function TopBar({ user, newMessages }: { user: StaffUser; newMessages: number | null }) {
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
          {newMessages !== null && <NotificationsBell count={newMessages} />}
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

function NotificationsBell({ count }: { count: number }) {
  const label = count > 0 ? `${count} new message${count > 1 ? "s" : ""}` : "No new messages";
  return (
    <Link href="/admin/messages?status=new" aria-label={label} title={label} className="relative rounded-full p-2 text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900">
      <Bell className="size-6" aria-hidden />
      <span
        className={cn(
          "absolute top-1 right-1 grid place-items-center rounded-full ring-2 ring-white",
          count > 0 ? "h-4 min-w-4 bg-accent-600 px-1 text-xs leading-none font-bold text-white" : "size-2.5 bg-brand-500",
        )}
      >
        {count > 0 ? (count > 9 ? "9+" : count) : null}
      </span>
    </Link>
  );
}
