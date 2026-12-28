import { ListPager } from "@/components/ui/list-pager";
import { Bell, Mail, MessageSquare, type LucideIcon } from "lucide-react";
import { Panel } from "@/components/admin/panel";
import { StatusBadge, type BadgeTone } from "@/components/admin/status-badge";
import type { DeliveryStatus, DonationDetail } from "@/lib/api-types";
import { longDate } from "../../giving-labels";

type Shown = "Sent" | "Pending" | "Failed";
const tone: Record<Shown, BadgeTone> = { Sent: "succeeded", Pending: "pending", Failed: "failed" };

/** Outbox statuses in the three words staff use. */
export function shownStatus(status: DeliveryStatus | string): Shown {
  if (status === "sent") return "Sent";
  if (status === "dead" || status === "failed") return "Failed";
  return "Pending";
}

/** Several emails at once (the staff alert): failed if any failed, else pending if any waits, else sent. */
export function overallStatus(counts: Record<string, number>): Shown | null {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total === 0) return null;
  if ((counts.dead ?? 0) + (counts.failed ?? 0) > 0) return "Failed";
  if ((counts.queued ?? 0) + (counts.sending ?? 0) > 0) return "Pending";
  return "Sent";
}

type Item = { key: string; icon: LucideIcon; title: string; detail: string; status: Shown; when: string | null; error?: string | null };

function items(d: DonationDetail): Item[] {
  const receipts: Item[] = d.pages.notifications.items.map((n) => ({
    key: n.id,
    icon: n.channel === "sms" ? MessageSquare : Mail,
    title: `Donation receipt (${n.channel})`,
    detail: `${n.status === "sent" ? "Sent" : "To"} ${n.recipient}`,
    status: shownStatus(n.status),
    when: n.sentAt ?? n.createdAt,
    error: n.status === "dead" || n.status === "failed" ? n.lastError : null,
  }));
  const bell = d.staffAlert.inApp.sent;
  const emailStatus = overallStatus(d.staffAlert.email);
  const staff: Item[] = bell + Object.values(d.staffAlert.email).length === 0 ? [] : [{
    key: "staff",
    icon: Bell,
    title: "Staff notification",
    detail: `Bell alert to ${bell} staff (${d.staffAlert.inApp.read} read)${emailStatus ? ` · email: ${Object.entries(d.staffAlert.email).map(([k, n]) => `${n} ${shownStatus(k).toLowerCase()}`).join(", ")}` : ""}`,
    status: emailStatus ?? "Sent",
    when: null,
  }];
  return [...receipts, ...staff];
}

/** Real delivery status of the donor's receipt and of the alert to staff (from the outbox, not assumed). */
export function NotificationsPanel({ donation, params }: { donation: DonationDetail; params: Record<string, string | undefined> }) {
  const list = items(donation);
  return (
    <Panel title="Notifications" className="p-4 sm:p-4">
      {list.length === 0 ? <p className="text-caption text-ink-500 sm:text-body">None yet. Receipts and staff alerts are sent once the payment is confirmed.</p> : (
        <ul className="divide-y divide-ink-100">
          {list.map(({ key, icon: Icon, title, detail, status, when, error }) => (
            <li key={key} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon className="size-4" aria-hidden /></span>
              <div className="min-w-0 flex-1 text-caption sm:text-body">
                <p className="truncate font-semibold text-ink-900">{title}</p>
                <p className="truncate text-ink-600" title={detail}>{detail}</p>
                {error && <p className="truncate text-danger" title={error}>{error}</p>}
              </div>
              <div className="shrink-0 text-right text-caption">
                <StatusBadge tone={tone[status]}>{status}</StatusBadge>
                {when && <p className="mt-0.5 text-ink-500">{longDate(when)}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ListPager params={params} name="notifications" list={donation.pages.notifications} />
    </Panel>
  );
}
