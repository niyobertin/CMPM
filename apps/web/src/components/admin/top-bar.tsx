import { Bell, ExternalLink } from "lucide-react";
import Link from "next/link";
import { can, roleLabels } from "@/auth/permissions";
import type { StaffUser } from "@/auth/session";
import { countNewMessages } from "@/cms/inbox-store";
import { buttonStyles } from "@/components/ui/button";
import { Breadcrumbs } from "./breadcrumbs";
import { UserMenu } from "./user-menu";

/** Sticky header of the dashboard: where you are, new messages, the website link and your account. */
export async function TopBar({ user }: { user: StaffUser }) {
  const newMessages = can(user.role, "inbox:read") ? await countNewMessages() : null;
  return (
    <header className="sticky top-0 z-20 border-b border-ink-100 bg-white/95 shadow-xs backdrop-blur">
      <div className="flex h-16 items-center gap-3 pr-4 pl-16 sm:pr-6 lg:pl-8">
        <Breadcrumbs />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <a href="/en" target="_blank" className={buttonStyles({ variant: "outline", size: "sm", className: "hidden h-9 border border-ink-200 text-ink-700 hover:border-brand-700 hover:bg-brand-50 hover:text-brand-700 sm:inline-flex" })}>
            <ExternalLink className="size-4" aria-hidden /> View website
          </a>
          {newMessages !== null && <MessagesBell count={newMessages} />}
          <span className="mx-1 hidden h-8 w-px bg-ink-100 sm:block" aria-hidden />
          <UserMenu name={user.name} email={user.email} roleLabel={roleLabels[user.role]} />
        </div>
      </div>
    </header>
  );
}

function MessagesBell({ count }: { count: number }) {
  const label = count > 0 ? `${count} new message${count > 1 ? "s" : ""}` : "No new messages";
  return (
    <Link href="/admin/messages?status=new" aria-label={label} title={label} className="relative rounded-full p-2 text-ink-500 transition-colors hover:bg-ink-50 hover:text-ink-900">
      <Bell className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-600 px-1 text-xs leading-none font-bold text-white ring-2 ring-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
