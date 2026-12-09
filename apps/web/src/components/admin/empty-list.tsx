import { FilterX } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type EmptyListProps = {
  icon: LucideIcon;
  /** "No donations yet" — shown when the list itself is empty. */
  title: string;
  description?: string;
  /** True when filters hide every row: then the text says so and offers to clear them. */
  filtered?: boolean;
  /** The list's address without filters, for "Clear filters". */
  clearHref?: string;
  /** e.g. a "New entry" button, shown when nothing exists yet. */
  action?: React.ReactNode;
  variant?: "card" | "bare";
};

/** Dashboard empty state that tells "nothing yet" apart from "nothing matches these filters". */
export function EmptyList({ icon, title, description, filtered, clearHref, action, variant = "card" }: EmptyListProps) {
  if (filtered) {
    const clear = clearHref && (
      <Link href={clearHref} className={buttonStyles({ variant: "outline", size: "sm" })}>
        <FilterX className="size-4" aria-hidden /> Clear filters
      </Link>
    );
    return <EmptyState icon={icon} size="sm" variant={variant} title="Nothing matches" description="No items fit this period, status or search. Try a wider range or clear the filters." action={clear} />;
  }
  return <EmptyState icon={icon} size="sm" variant={variant} title={title} description={description} action={action} />;
}

/** The same, as one full-width row inside a table body. */
export function EmptyRow({ colSpan, ...props }: EmptyListProps & { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0 whitespace-normal">
        <EmptyList variant="bare" {...props} />
      </td>
    </tr>
  );
}
