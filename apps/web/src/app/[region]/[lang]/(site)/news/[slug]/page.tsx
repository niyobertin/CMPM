import Image from "next/image";
import { notFound } from "next/navigation";
import { slugParams } from "@/lib/static-params";
import { getNewsPost, getNewsSlugs, getRelatedPosts } from "@/content/news";
import type { NewsPost } from "@/content/types";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { articleData } from "@/lib/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateStaticParams() {
  return slugParams(await getNewsSlugs());
}

/** The whole page depends on the slug, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[region]/[lang]/news/[slug]">) {
  const post = await getNewsPost((await params).slug);
  if (!post) return {};
  const article = { publishedTime: post.createdAt || undefined, modifiedTime: post.updatedAt || undefined };
  return pageMetadata({ path: `/news/${post.slug}`, title: post.title, description: post.excerpt, image: post.image.src, article });
}

export default async function NewsPostPage({ params }: PageProps<"/[region]/[lang]/news/[slug]">) {
  const { slug } = await params;
  const [t, locale, post, related] = await Promise.all([getDictionary(), getLocale(), getNewsPost(slug), getRelatedPosts(slug)]);
  if (!post) notFound();

  return (
    <>
      <JsonLd data={articleData({ path: `/${locale}/news/${slug}`, title: post.title, description: post.excerpt, image: post.image.src, published: post.createdAt, modified: post.updatedAt })} />
      <PageHero breadcrumbs={trail(t, post.title, { href: "/news", label: t.nav.news })} eyebrow={formatDate(post.createdAt, locale)} title={post.title} intro={post.excerpt} image={post.image} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <article className="rich-text text-lg leading-relaxed text-ink-700" dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />
            {isUpdated(post) && (
              <p className="mt-8 text-sm text-ink-500">
                {t.pages.news.updated} <time dateTime={post.updatedAt}>{formatDate(post.updatedAt, locale)}</time>
              </p>
            )}
          </Reveal>
          <Reveal delay={0.1}>
            <RelatedPosts title={t.pages.news.related} posts={related} moreLabel={t.common.readMore} />
          </Reveal>
        </div>
      </Section>
      <CtaBand />
    </>
  );
}

/** Show "Updated" only when the article changed on a later day than it was written. */
function isUpdated(post: NewsPost): boolean {
  return Boolean(post.updatedAt) && post.updatedAt.slice(0, 10) > post.createdAt.slice(0, 10);
}

type RelatedPostsProps = { title: string; posts: NewsPost[]; moreLabel: string };

function RelatedPosts({ title, posts, moreLabel }: RelatedPostsProps) {
  return (
    <aside className="rounded-2xl border border-ink-100 bg-sand-50 p-6">
      <h2 className="mb-5 text-xl font-bold">{title}</h2>
      <ul className="space-y-5">
        {posts.map((post) => (
          <li key={post.slug}>
            <LocalizedLink href={`/news/${post.slug}`} className="group flex gap-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-lg">
                <Image src={post.image.src} alt={post.image.alt} fill sizes="80px" className="object-cover transition-transform group-hover:scale-105" />
              </div>
              <div>
                <p className="font-semibold text-ink-900 group-hover:text-brand-700">{post.title}</p>
                <p className="mt-1 text-sm font-semibold text-accent-700">{moreLabel} →</p>
              </div>
            </LocalizedLink>
          </li>
        ))}
      </ul>
    </aside>
  );
}
