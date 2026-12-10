import { ArrowRight, Newspaper } from "lucide-react";
import Image from "next/image";
import { getNewsPosts } from "@/content/news";
import { photos } from "@/content/photos";
import type { NewsPost } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { NewsCard } from "@/components/cards/news-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { PagedList } from "@/components/ui/paged-list";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.news.title, t.pages.news.intro);
}

export default async function NewsPage() {
  const [t, locale, posts] = await Promise.all([getDictionary(), getLocale(), getNewsPosts()]);
  const featured = posts.find((post) => post.featured) ?? posts[0];
  const rest = posts.filter((post) => post.slug !== featured?.slug);
  const news = t.pages.news;

  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.news)} title={news.title} intro={news.intro} image={photos.greetingChildren} />
      <Section>
        {featured ? <PostList featured={featured} rest={rest} locale={locale} t={t} /> : <SiteEmpty icon={Newspaper} title={t.empty.news.title} text={t.empty.news.text} actionLabel={t.empty.backHome} />}
      </Section>
      <CtaBand />
    </>
  );
}

type PostListProps = { featured: NewsPost; rest: NewsPost[]; locale: Locale; t: Dictionary };

function PostList({ featured, rest, locale, t }: PostListProps) {
  const news = t.pages.news;
  return (
    <>
      <FeaturedPost post={featured} locale={locale} badge={news.featured} cta={news.readArticle} />
      {rest.length > 0 && (
        <>
          <SectionHeading title={news.latest} className="mt-16" />
          <PagedList grid={3} labels={t.pagination} tone="site">
            {rest.map((post) => (
              <NewsCard key={post.slug} post={post} locale={locale} moreLabel={t.common.readMore} />
            ))}
          </PagedList>
        </>
      )}
    </>
  );
}

type FeaturedPostProps = { post: NewsPost; locale: Locale; badge: string; cta: string };

function FeaturedPost({ post, locale, badge, cta }: FeaturedPostProps) {
  return (
    <Reveal className="grid overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card lg:grid-cols-2">
      <div className="relative aspect-[16/10] lg:aspect-auto">
        <Image src={post.image.src} alt={post.image.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        <Badge tone="accent" className="absolute top-4 left-4">{badge}</Badge>
      </div>
      <div className="flex flex-col justify-center p-8 lg:p-12">
        <time dateTime={post.createdAt} className="text-sm font-semibold text-brand-700">
          {formatDate(post.createdAt, locale)}
        </time>
        <h2 className="mt-3 text-3xl font-semibold">{post.title}</h2>
        <p className="mt-4 text-lg text-ink-600">{post.excerpt}</p>
        <LocalizedLink href={`/news/${post.slug}`} className={buttonStyles({ variant: "donate", className: "mt-8 self-start" })}>
          {cta} <ArrowRight className="size-4" aria-hidden />
        </LocalizedLink>
      </div>
    </Reveal>
  );
}
