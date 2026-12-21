import { Mail, Phone, User } from "lucide-react";
import { Panel } from "@/components/admin/panel";
import type { DonationDetail } from "@/lib/api-types";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

/** The donor's details, as recorded with the gift. */
export function DonorPanel({ donation }: { donation: DonationDetail }) {
  const { donor } = donation;
  const display = donor.organization ?? donor.name;
  const phone = donor.phone ?? donation.payerPhone;
  return (
    <Panel title="Donor information" className="p-4 sm:p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-50 text-title font-bold text-brand-700" aria-hidden>{initials(display) || <User className="size-5" />}</span>
        <div className="min-w-0 space-y-0.5 text-caption sm:text-body">
          <p className="truncate font-semibold text-ink-900">{display}</p>
          {donor.organization && <p className="truncate text-ink-600">Contact: {donor.name}</p>}
          {donor.email && <p className="flex items-center gap-1.5 text-ink-700"><Mail className="size-3.5 shrink-0" aria-hidden /><a href={`mailto:${donor.email}`} className="truncate hover:underline">{donor.email}</a></p>}
          {phone && <p className="flex items-center gap-1.5 text-ink-700"><Phone className="size-3.5 shrink-0" aria-hidden /><a href={`tel:+${phone.replace(/\D/g, "")}`} className="hover:underline">{phone}</a></p>}
          <p className="text-ink-500">{donor.type === "organization" ? "Organization account" : "Individual donor"}{donation.anonymous ? " · asked to stay anonymous in public lists" : ""}</p>
        </div>
      </div>
    </Panel>
  );
}
