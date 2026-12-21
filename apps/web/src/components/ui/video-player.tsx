import { cn } from "@/lib/cn";

/** Embed address for a YouTube or Vimeo link, or null for anything else. */
function embedUrl(src: string): string | null {
  try {
    const url = new URL(src);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
    if (host === "youtube.com" && url.searchParams.get("v")) return `https://www.youtube-nocookie.com/embed/${url.searchParams.get("v")}`;
    if (host === "vimeo.com" && /^\/\d+/.test(url.pathname)) return `https://player.vimeo.com/video${url.pathname}`;
  } catch {
    return null;
  }
  return null;
}

type VideoPlayerProps = { src: string; title: string; className?: string };

/** A YouTube/Vimeo embed or a native player for an uploaded file. */
export function VideoPlayer({ src, title, className }: VideoPlayerProps) {
  const embed = embedUrl(src);
  const frame = cn("aspect-video w-full overflow-hidden rounded-2xl bg-ink-900", className);
  if (embed) return <iframe src={embed} title={title} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className={frame} />;
  return <video src={src} controls preload="metadata" playsInline aria-label={title} className={frame} />;
}
