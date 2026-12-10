import { getTestimonials } from "@/content/community";
import { getDictionary } from "@/i18n/dictionaries";
import { TestimonialMarquee } from "@/components/sections/testimonial-marquee";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";

export async function TestimonialBand() {
  const [t, testimonials] = await Promise.all([getDictionary(), getTestimonials()]);
  return (
    <Section tone="sky">
      <SectionHeading
        title={t.home.testimonialsTitle}
        intro={t.home.testimonialsIntro}
        align="center"
        action={{ href: "/testimonials", label: t.common.viewAll }}
      />
      <TestimonialMarquee testimonials={testimonials} label={t.home.testimonialsTitle} />
    </Section>
  );
}
