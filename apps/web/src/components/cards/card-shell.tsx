import { ArrowRight } from "lucide-react";
import Image from "next/image";
import type { Photo } from "@/content/types";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

type CardShellProps = {
  href: string;
  image: Photo;
  children: React.ReactNode;
  /** Overlay on the image corner, e.g. a date badge. */
  badge?: React.ReactNode;
  className?: string;
};

/** Shared card frame: zooming image on top, content below, whole card is a link. */
export function CardShell({ href, image, children, badge, className }: CardShellProps) {
  return (
    <LocalizedLink
      href={href}
      className={cn(
        "group flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-3",
        "transition duration-300 hover:-translate-y-1 hover:shadow-card-hover",
        className,
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-ink-100">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {badge && <div className="absolute top-3 left-3">{badge}</div>}
      </div>
      <div className="flex flex-1 flex-col px-3 pt-5 pb-3">{children}</div>
    </LocalizedLink>
  );
}

/** "Read more →" line pinned to the bottom of a card. */
export function CardMore({ label }: { label: string }) {
  return (
    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-ink-900">
      {label}
      <ArrowRight className="size-4 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden />
    </span>
  );
}
