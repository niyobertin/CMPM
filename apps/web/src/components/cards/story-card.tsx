import Image from "next/image";
import type { FocusArea, Photo } from "@/content/types";
import { focusIcons } from "@/components/ui/focus-icons";
import { IconBadge } from "@/components/ui/icon-badge";
import { CardMore } from "./card-shell";
import { LocalizedLink } from "@/components/ui/localized-link";

type StoryCardProps = {
  href: string;
  image: Photo;
  focus: FocusArea;
  title: string;
  text: string;
  moreLabel: string;
};

/** Horizontal image + text card used for impact stories. */
export function StoryCard({ href, image, focus, title, text, moreLabel }: StoryCardProps) {
  return (
    <LocalizedLink
      href={href}
      className="group grid overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover sm:grid-cols-5"
    >
      <div className="relative aspect-[16/10] overflow-hidden sm:col-span-2 sm:aspect-auto">
        <Image src={image.src} alt={image.alt} fill sizes="(min-width: 640px) 20vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-col p-6 sm:col-span-3">
        <IconBadge icon={focusIcons[focus]} className="mb-3 size-10" />
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">{text}</p>
        <CardMore label={moreLabel} />
      </div>
    </LocalizedLink>
  );
}
