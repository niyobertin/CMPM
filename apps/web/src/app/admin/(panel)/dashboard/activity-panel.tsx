import { CircleMinus, CirclePlus, History, LogIn, Pencil, Trash2, Upload, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { listAudit } from "@/cms/inbox-store";
import { Panel } from "@/components/admin/panel";
import { cn } from "@/lib/cn";
import { PanelTitle } from "./messages-panel";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

const actionIcons: Record<string, { icon: LucideIcon; tone: string }> = {
  create: { icon: CirclePlus, tone: "text-brand-600" },
  publish: { icon: CirclePlus, tone: "text-brand-600" },
  unpublish: { icon: CircleMinus, tone: "text-ink-500" },
  update: { icon: Pencil, tone: "text-sky-700" },
  delete: { icon: Trash2, tone: "text-danger" },
  upload: { icon: Upload, tone: "text-brand-600" },
  login: { icon: LogIn, tone: "text-ink-400" },
};

/** Latest changes (sign-ins left out to keep the list useful). */
export async function ActivityPanel() {
  const events = (await listAudit(30)).filter((event) => !event.action.startsWith("login") && event.action !== "logout").slice(0, 5);
  return (
    <Panel>
      <PanelTitle title="Recent activity" href="/admin/audit" link="View audit log" />
      {events.length === 0 && <EmptyState variant="bare" size="sm" icon={History} title="No changes yet" description="Edits, uploads and publishing show here as they happen." />}
      <ul className="space-y-4">
        {events.map((event) => {
          const { icon: Icon, tone } = actionIcons[event.action] ?? actionIcons.update;
          return (
            <li key={event.id} className="flex gap-3">
              <Icon className={cn("mt-0.5 size-6 shrink-0", tone)} strokeWidth={1.75} aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold text-ink-900">{event.summary}</p>
                <p className="text-body text-ink-500">{event.userName ?? "System"} · {timeFormat.format(new Date(event.createdAt))}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
