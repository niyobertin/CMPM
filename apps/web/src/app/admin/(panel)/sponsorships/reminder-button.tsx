import { BellRing } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import type { SponsorshipRow } from "@/lib/api-types";
import { remindPastDueAction, sendReminderAction } from "./actions";

const sending = { confirmLabel: "Send", pendingLabel: "Sending…" };

/** Emails one sponsor whose payment is late; renders nothing otherwise. */
export function ReminderButton({ row }: { row: SponsorshipRow }) {
  if (row.paymentStatus !== "overdue" && row.paymentStatus !== "past_due") return null;
  return (
    <form>
      <ConfirmButton {...sending} label={`Send a reminder for ${row.reference}`} title="Send reminder" message={`Email ${row.sponsor.name} a reminder about the late payment on ${row.reference}?`} successMessage="Reminder sent." formAction={sendReminderAction.bind(null, row.id)} className="h-8 px-2 text-caption">
        <BellRing className="size-3.5" aria-hidden /> Remind
      </ConfirmButton>
    </form>
  );
}

export function RemindPastDueButton({ count }: { count: number }) {
  return (
    <form>
      <ConfirmButton {...sending} variant="outline" title="Send reminders" message={`Email a reminder to every past-due sponsor (${count} sponsorship${count === 1 ? "" : "s"})?`} successMessage="Reminders sent." formAction={remindPastDueAction}>
        <BellRing className="size-4" aria-hidden /> Remind past due
      </ConfirmButton>
    </form>
  );
}
