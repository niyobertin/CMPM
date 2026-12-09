import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ContactForm } from "@/components/forms/contact-form";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";
import { ContactDetails } from "@/components/sections/contact-details";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.contact.title, t.pages.contact.intro);
}

export default async function ContactPage() {
  const t = await getDictionary();
  const contact = t.pages.contact;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.contact)} title={contact.title} intro={contact.intro} image={photos.teamWithVillagers} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-3">
          <Reveal>
            <ContactDetails t={contact} />
          </Reveal>
          <Reveal delay={0.1} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card sm:p-8 lg:col-span-2">
            <h2 className="text-2xl font-extrabold">{contact.formTitle}</h2>
            <p className="mt-1 mb-6 text-ink-600">{contact.formIntro}</p>
            <ContactForm t={t.forms} />
          </Reveal>
        </div>
      </Section>
    </>
  );
}
