import type { Programme } from "@/content/types";
import { Badge } from "@/components/ui/badge";
import { CardMore, CardShell } from "./card-shell";

type ProgrammeCardProps = { programme: Programme; moreLabel: string; statusLabel: string };

export function ProgrammeCard({ programme, moreLabel, statusLabel }: ProgrammeCardProps) {
  return (
    <CardShell href={`/programmes/${programme.slug}`} image={programme.image} badge={<Badge>{statusLabel}</Badge>}>
      <h3 className="text-lg font-bold">{programme.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-600">{programme.summary}</p>
      <CardMore label={moreLabel} />
    </CardShell>
  );
}
