import { getNewsPosts } from "@/content/news";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { NewsCard } from "@/components/cards/news-card";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";

export async function LatestNews() {
  const [t, locale, posts] = await Promise.all([getDictionary(), getLocale(), getNewsPosts(3)]);
  if (posts.length === 0) return null;
  return (
    <Section>
      <SectionHeading title={t.home.newsTitle} action={{ href: "/news", label: t.common.viewAll }} />
      <CardGrid>
        {posts.map((post) => (
          <NewsCard key={post.slug} post={post} locale={locale} moreLabel={t.common.readMore} />
        ))}
      </CardGrid>
    </Section>
  );
}
