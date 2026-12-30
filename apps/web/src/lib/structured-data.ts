import type { ContactSettings, SocialSettings } from "@cmp/shared/settings";
import { siteConfig } from "@/config/site";

const absolute = (url: string) => new URL(url, siteConfig.url).toString();
const organizationId = () => `${siteConfig.url}/#organization`;

type OrganizationFacts = { description: string; contact: ContactSettings; social: SocialSettings };

/**
 * The organisation and its website, from what the site already publishes. The postal address is left
 * out until the ministry confirms it (docs/seo.md).
 */
export function organizationData({ description, contact, social }: OrganizationFacts) {
  const organization = {
    "@type": "NGO",
    "@id": organizationId(),
    name: siteConfig.legalName,
    alternateName: siteConfig.alternateNames,
    url: siteConfig.url,
    logo: absolute(siteConfig.logo),
    description,
    email: contact.email || undefined,
    telephone: contact.phone || undefined,
    sameAs: Object.values(social).filter((url) => url.startsWith("https://")),
  };
  const website = { "@type": "WebSite", "@id": `${siteConfig.url}/#website`, name: siteConfig.legalName, url: siteConfig.url, publisher: { "@id": organizationId() } };
  return { "@context": "https://schema.org", "@graph": [organization, website] };
}

type ArticleFacts = { path: string; title: string; description: string; image: string; published?: string; modified?: string };

export function articleData({ path, title, description, image, published, modified }: ArticleFacts) {
  const organization = { "@type": "Organization", "@id": organizationId(), name: siteConfig.legalName, url: siteConfig.url, logo: absolute(siteConfig.logo) };
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    image: [absolute(image)],
    datePublished: published || undefined,
    dateModified: modified || published || undefined,
    mainEntityOfPage: absolute(path),
    url: absolute(path),
    // Posts carry no named writer, so the organisation is the author.
    author: organization,
    publisher: organization,
  };
}

/** `items` run from Home to the current page; the last has no address of its own. */
export function breadcrumbData(items: { label: string; href?: string }[], locale: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ label, href }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: label,
      item: href ? absolute(`/${locale}${href === "/" ? "" : href}`) : undefined,
    })),
  };
}
