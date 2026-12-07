import type { NewsPost } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/format";
import { CardMore, CardShell } from "./card-shell";

type NewsCardProps = { post: NewsPost; locale: Locale; moreLabel: string };

export function NewsCard({ post, locale, moreLabel }: NewsCardProps) {
  return (
    <CardShell href={`/news/${post.slug}`} image={post.image}>
      <time dateTime={post.publishedAt} className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
        {formatDate(post.publishedAt, locale)}
      </time>
      <h3 className="mt-2 text-lg font-bold">{post.title}</h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-600">{post.excerpt}</p>
      <CardMore label={moreLabel} />
    </CardShell>
  );
}
