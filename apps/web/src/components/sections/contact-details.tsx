import { Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { getSettings } from "@/cms/store";
import type { Dictionary } from "@/i18n/dictionaries";
import { IconBadge } from "@/components/ui/icon-badge";

type Labels = Dictionary["pages"]["contact"];

/** Office addresses, email, phone and map link from admin Settings. Empty values are skipped. */
export async function ContactDetails({ t }: { t: Labels }) {
  const contact = await getSettings("contact");
  return (
    <div className="space-y-4">
      {contact.usOffice && <DetailCard icon={MapPin} title={t.officeTitle}>{contact.usOffice}</DetailCard>}
      {contact.rwandaOffice && (
        <DetailCard icon={MapPin} title={t.rwandaOfficeTitle}>
          {contact.rwandaOffice}
          {contact.mapUrl && <ExternalLink href={contact.mapUrl}>{t.mapCta}</ExternalLink>}
        </DetailCard>
      )}
      {contact.email && (
        <DetailCard icon={Mail} title={t.emailTitle}>
          <ExternalLink href={`mailto:${contact.email}`}>{contact.email}</ExternalLink>
        </DetailCard>
      )}
      {contact.phone && (
        <DetailCard icon={Phone} title={t.phoneTitle}>
          <ExternalLink href={`tel:${contact.phone.replace(/\s+/g, "")}`}>{contact.phone}</ExternalLink>
        </DetailCard>
      )}
    </div>
  );
}

function DetailCard({ icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 rounded-xl bg-sand-50 p-6">
      <IconBadge icon={icon} />
      <div className="min-w-0">
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="mt-1 space-y-1 break-words text-ink-600">{children}</div>
      </div>
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="block font-semibold text-brand-700 underline-offset-4 hover:underline">
      {children}
    </a>
  );
}
