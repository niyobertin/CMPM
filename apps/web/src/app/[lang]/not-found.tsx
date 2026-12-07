import { getDictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";

export default async function NotFound() {
  const t = await getDictionary();
  return (
    <Section className="text-center">
      <p className="font-display text-7xl font-extrabold text-brand-200">404</p>
      <h1 className="mt-4 text-3xl font-extrabold">{t.pages.notFound.title}</h1>
      <p className="mt-3 text-ink-600">{t.pages.notFound.text}</p>
      <ButtonLink href="/" className="mt-8">
        {t.pages.notFound.cta}
      </ButtonLink>
    </Section>
  );
}
