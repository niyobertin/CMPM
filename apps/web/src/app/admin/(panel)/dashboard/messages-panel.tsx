import { ArrowRight, Inbox } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { listMessages } from "@/cms/inbox-store";
import { Panel } from "@/components/admin/panel";
import { buttonStyles } from "@/components/ui/button";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

export async function MessagesPanel() {
  const messages = (await listMessages()).slice(0, 4);
  return (
    <Panel>
      <PanelTitle title="Latest messages" href="/admin/messages" link="All messages" />
      {messages.length === 0 ? (
        <EmptyState variant="bare" size="sm" icon={Inbox} title="No messages yet" description="Enquiries from the Contact page will show here."
          action={<Link href="/admin/messages" className={buttonStyles({ variant: "outline", size: "sm" })}>Open inbox</Link>} />
      ) : (
        <ul className="divide-y divide-ink-100">
          {messages.map((message) => (
            <li key={message.id} className="py-3">
              <p className="flex items-center gap-2 font-semibold">
                {message.name}
                {message.status === "new" && <span className="rounded-full bg-accent-500/15 px-2 text-caption text-accent-700">New</span>}
              </p>
              <p className="truncate text-body text-ink-600">{message.message}</p>
              <p className="text-caption text-ink-400">{timeFormat.format(new Date(message.createdAt))}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function PanelTitle({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="text-title font-bold text-ink-900">{title}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-body font-bold text-brand-700 hover:underline">
        {link} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
