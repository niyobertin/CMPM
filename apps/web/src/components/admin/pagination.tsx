import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

type Props = {
  /** The page's current address parameters; filters are kept in the links. */
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
};

function pageHref(basePath: string, params: Props["params"], page: number): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, page: page > 1 ? String(page) : undefined })) if (value) query.set(key, value);
  return query.size ? `${basePath}?${query}` : basePath;
}

/** "Showing 51–100 of 350" with previous/next links; hidden when everything fits on one page. */
export function Pagination({ params, page, pageSize, total, basePath }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-caption text-ink-600">
      <p>Showing {first}–{last} of {total}</p>
      <div className="flex gap-2">
        {page > 1 && <Link href={pageHref(basePath, params, page - 1)} className={buttonStyles({ variant: "outline", size: "sm" })}><ChevronLeft className="size-4" aria-hidden /> Previous</Link>}
        {page < pages && <Link href={pageHref(basePath, params, page + 1)} className={buttonStyles({ variant: "outline", size: "sm" })}>Next <ChevronRight className="size-4" aria-hidden /></Link>}
      </div>
    </nav>
  );
}
