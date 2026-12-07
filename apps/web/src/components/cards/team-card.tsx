import { UserRound } from "lucide-react";
import Image from "next/image";
import type { TeamMember } from "@/content/types";

/** Leadership card: photo (or a person icon until one exists), name, role and bio. */
export function TeamCard({ member }: { member: TeamMember }) {
  return (
    <article className="group h-full overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-50 sm:aspect-square">
        {member.photo ? (
          <Image
            src={member.photo.src}
            alt={member.photo.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <UserRound aria-hidden className="absolute inset-0 m-auto size-20 text-brand-200" />
        )}
      </div>
      <div className="p-5">
        <h3 className="text-lg font-bold">{member.name}</h3>
        <p className="text-sm font-semibold text-accent-600">{member.role}</p>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">{member.bio}</p>
      </div>
    </article>
  );
}
