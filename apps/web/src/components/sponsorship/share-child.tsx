import type { Dictionary } from "@/i18n/dictionaries";
import { ShareLinks } from "@/components/ui/share-links";

type ShareChildProps = { message: string; t: Dictionary["child"] };

/** Shares the child's page: the phone's share sheet, WhatsApp, Facebook or copy link. */
export function ShareChild({ message, t }: ShareChildProps) {
  return <ShareLinks message={message} title={t.shareTitle} labels={{ share: t.share, copyLink: t.copyLink, copied: t.copied }} />;
}
