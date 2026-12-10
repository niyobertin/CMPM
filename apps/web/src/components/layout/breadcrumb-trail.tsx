import { getDictionary } from "@/i18n/dictionaries";
import { breadcrumbLabels } from "@/config/navigation";
import { Container } from "@/components/ui/layout";
import { Breadcrumbs } from "./breadcrumbs";

type BreadcrumbTrailProps = { current?: string; tone?: "light" | "dark"; className?: string };

/** Breadcrumbs with labels from the current language's dictionary. */
export async function BreadcrumbTrail({ current, tone, className }: BreadcrumbTrailProps) {
  const t = await getDictionary();
  return <Breadcrumbs labels={breadcrumbLabels(t)} current={current} tone={tone} className={className} />;
}

/**
 * Breadcrumb bar under the header for pages without a hero photo (receipts, sponsor portal…).
 * Pages with a hero show the trail inside the hero instead, so this bar hides itself there.
 */
export function BreadcrumbBar() {
  return (
    <div className="border-b border-ink-100 bg-white has-hero:hidden">
      <Container className="py-3">
        <BreadcrumbTrail />
      </Container>
    </div>
  );
}
