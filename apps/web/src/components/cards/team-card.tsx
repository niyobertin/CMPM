import { Mail, Phone, UserRound } from "lucide-react";
import Image from "next/image";
import type { TeamMember } from "@/content/types";

/** Leadership card: round photo (or a person icon until one exists), name, role and how to reach them. */
export function TeamCard({ member }: { member: TeamMember }) {
  return (
    <article className="group flex h-full flex-col items-center rounded-2xl border border-ink-100 bg-white p-6 text-center shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative size-32 shrink-0 overflow-hidden rounded-full bg-brand-50 ring-4 ring-brand-50 sm:size-36">
        {member.photo ? (
          <Image
            src={member.photo.src}
            alt={member.photo.alt}
            fill
            sizes="144px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <UserRound aria-hidden className="absolute inset-0 m-auto size-14 text-brand-400" />
        )}
      </div>
      <h3 className="mt-5 text-lg font-bold">{member.name}</h3>
      <p className="text-sm font-semibold text-accent-700">{member.role}</p>
      <Contacts member={member} />
    </article>
  );
}

/** Tap-to-email and tap-to-call links; nothing shows when no contact was given. */
function Contacts({ member }: { member: TeamMember }) {
  if (!member.email && !member.phone) return null;
  const link =
    "flex min-w-0 items-center justify-center gap-2 rounded-md py-1 text-sm text-ink-700 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none";
  return (
    <ul className="mt-3 w-full space-y-1">
      {member.email && (
        <li>
          <a href={`mailto:${member.email}`} className={link}>
            <Mail className="size-4 shrink-0 text-brand-700" aria-hidden /> <span className="truncate">{member.email}</span>
          </a>
        </li>
      )}
      {member.phone && (
        <li>
          <a href={`tel:${member.phone.replace(/[^\d+]/g, "")}`} className={link}>
            <Phone className="size-4 shrink-0 text-brand-700" aria-hidden /> <span>{member.phone}</span>
          </a>
        </li>
      )}
    </ul>
  );
}
