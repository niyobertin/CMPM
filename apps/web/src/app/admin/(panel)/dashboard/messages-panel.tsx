import { ArrowRight, Mail } from "lucide-react";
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
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700"><Mail className="size-8" strokeWidth={1.75} aria-hidden /></span>
          <p className="text-ink-600">No messages yet.</p>
          <Link href="/admin/messages" className={buttonStyles({ variant: "outline", size: "md", className: "rounded-xl" })}>Open inbox</Link>
        </div>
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
