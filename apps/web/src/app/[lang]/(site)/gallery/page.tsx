import { Images } from "lucide-react";
import { getGalleryPhotos } from "@/content/community";
import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { Section } from "@/components/ui/layout";
import { CtaBand } from "@/components/sections/cta-band";
import { SiteEmpty } from "@/components/ui/site-empty";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.gallery.title, t.pages.gallery.intro);
}

export default async function GalleryPage() {
  const [t, galleryPhotos] = await Promise.all([getDictionary(), getGalleryPhotos()]);
  const gallery = t.pages.gallery;
  const filters = {
    label: gallery.filterBy,
    options: [
      { value: "all" as const, label: t.common.all },
      { value: "shelter" as const, label: t.focus.shelter.title },
      { value: "water" as const, label: t.focus.water.title },
      { value: "light" as const, label: t.focus.light.title },
      { value: "learning" as const, label: t.focus.learning.title },
      { value: "community" as const, label: gallery.community },
    ],
  };

  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.gallery)} title={gallery.title} intro={gallery.intro} image={photos.distributionGathering} />
      <Section>
        {galleryPhotos.length > 0 ? (
          <GalleryGrid photos={galleryPhotos} filters={filters} lightboxLabels={gallery} pagination={t.pagination} emptyFilter={{ ...t.empty.galleryFilter, clear: t.empty.clearFilters }} />
        ) : (
          <SiteEmpty icon={Images} {...t.empty.gallery} actionLabel={t.empty.backHome} />
        )}
      </Section>
      <CtaBand />
    </>
  );
}
