import { ArrowLeft, type LucideIcon } from "lucide-react";
import { ButtonLink } from "./button";
import { EmptyState } from "./empty-state";

type SiteEmptyProps = {
  icon: LucideIcon;
  title: string;
  text: string;
  /** Where the button goes; defaults to the home page. */
  href?: string;
  /** The button text, e.g. "Back to Home". Leave out for no button. */
  actionLabel?: string;
};

/** Public-site empty section: the shared empty state with one outline button that moves the visitor on. */
export function SiteEmpty({ icon, title, text, href = "/", actionLabel }: SiteEmptyProps) {
  const action = actionLabel && (
    <ButtonLink href={href} variant="outline" className="rounded-full">
      {href === "/" && <ArrowLeft className="size-4" aria-hidden />} {actionLabel}
    </ButtonLink>
  );
  return <EmptyState icon={icon} title={title} description={text} action={action} />;
}
