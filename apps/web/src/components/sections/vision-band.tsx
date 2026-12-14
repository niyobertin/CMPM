import { Suspense } from "react";
import { getPublicStudents } from "@/content/students";
import { intlLocales } from "@/i18n/config";
import { getLocale, type Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";
import { SponsorStudents } from "@/components/sponsorship/sponsor-students";
import { SponsorStudentsSkeleton } from "./loading-skeletons";

/** "About us": the CMPI mission, then the children who still need a sponsor (from the API). */
export function VisionBand({ t }: { t: Dictionary }) {
  return (
    <Section className="overflow-hidden">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="mb-4 text-4xl leading-tight font-semibold sm:text-5xl">{t.home.visionTitle}</h2>
        <p className="mb-4 text-lg leading-relaxed text-ink-600">{t.home.visionText}</p>
        <p className="text-lg leading-relaxed text-ink-600">{t.home.visionText2}</p>
        <ButtonLink href="/about" variant="outline" className="mt-8">{t.home.visionCta}</ButtonLink>
      </Reveal>
      {/* Full container width so five children fit on one line on a large desktop. */}
      <div className="mt-16 sm:mt-20">
        <Suspense fallback={<SponsorStudentsSkeleton />}>
          <StudentsNeedingSponsor t={t} />
        </Suspense>
      </div>
    </Section>
  );
}

async function StudentsNeedingSponsor({ t }: { t: Dictionary }) {
  const [students, locale] = await Promise.all([getPublicStudents(), getLocale()]);
  if (students.length === 0) return null;
  // Sponsorship is monthly, so a child stays visible every month; the API puts those with nothing yet first.
  return <SponsorStudents students={students.slice(0, 5)} t={t} intlLocale={intlLocales[locale]} />;
}
