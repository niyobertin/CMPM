import { MapPin } from "lucide-react";
import { siteConfig } from "@/config/site";
import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ContactForm } from "@/components/forms/contact-form";
import { IconBadge } from "@/components/ui/icon-badge";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";
import { PageHero } from "@/components/sections/page-hero";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.contact.title, t.pages.contact.intro);
}

export default async function ContactPage() {
  const t = await getDictionary();
  const contact = t.pages.contact;
  return (
    <>
      <PageHero title={contact.title} intro={contact.intro} image={photos.communityMeeting} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-3">
          <Reveal className="space-y-4">
            <div className="flex gap-4 rounded-xl bg-sand-50 p-6">
              <IconBadge icon={MapPin} />
              <div>
                <h2 className="text-lg font-bold">{contact.officeTitle}</h2>
                <p className="mt-1 text-ink-600">{siteConfig.usOffice}</p>
              </div>
            </div>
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
