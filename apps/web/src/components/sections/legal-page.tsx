import { photos } from "@/content/photos";
import type { LegalDocument } from "@/content/legal";
import type { Dictionary } from "@/i18n/dictionaries";
import { Section } from "@/components/ui/layout";
import { PageHero } from "@/components/sections/page-hero";
import { getBrand } from "@/lib/region";
import { trail } from "@/lib/trail";

/** A policy page: hero, last-updated line and numbered plain-text sections. */
export async function LegalPage({ t, doc }: { t: Dictionary; doc: LegalDocument }) {
  const { name } = await getBrand();
  const named = (text: string) => text.replaceAll("{org}", name);
  return (
    <>
      <PageHero compact breadcrumbs={trail(t, doc.title)} title={doc.title} intro={named(doc.intro)} image={photos.greetingChildren} />
      <Section>
        <article className="mx-auto max-w-3xl">
          <p className="text-sm font-semibold text-ink-500">Last updated: {doc.updated}</p>
          <div className="mt-8 space-y-10">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-2xl font-semibold text-ink-900">{section.heading}</h2>
                {section.paragraphs.map((text) => (
                  <p key={text} className="mt-3 leading-relaxed text-ink-700">{named(text)}</p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </Section>
    </>
  );
}
