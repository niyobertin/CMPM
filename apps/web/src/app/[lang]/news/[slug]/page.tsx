import Image from "next/image";
import { notFound } from "next/navigation";
import { getNewsPost, getNewsSlugs, getRelatedPosts } from "@/content/news";
import type { NewsPost } from "@/content/types";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

export async function generateStaticParams() {
  return (await getNewsSlugs()).map((slug) => ({ slug }));
}

/** The whole page depends on the slug, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/news/[slug]">) {
  const post = await getNewsPost((await params).slug);
  return post ? pageMetadata(post.title, post.excerpt, post.image.src) : {};
}

export default async function NewsPostPage({ params }: PageProps<"/[lang]/news/[slug]">) {
  const { slug } = await params;
  const [t, locale, post, related] = await Promise.all([getDictionary(), getLocale(), getNewsPost(slug), getRelatedPosts(slug)]);
  if (!post) notFound();

  return (
    <>
      <PageHero eyebrow={formatDate(post.publishedAt, locale)} title={post.title} intro={post.excerpt} image={post.image} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <article className="space-y-5 text-lg leading-relaxed text-ink-700">
              {post.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </article>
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
