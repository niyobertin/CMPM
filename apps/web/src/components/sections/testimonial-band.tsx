import { getTestimonials } from "@/content/community";
import { getDictionary } from "@/i18n/dictionaries";
import { TestimonialCard } from "@/components/cards/testimonial-card";
import { CardGrid } from "@/components/ui/card-grid";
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
      <CardGrid cols={2}>
        {testimonials.map((testimonial) => (
          <TestimonialCard key={testimonial.slug} testimonial={testimonial} />
        ))}
      </CardGrid>
    </Section>
  );
}
