"use client";

import { Eye } from "lucide-react";
import { isRichText, paragraphs } from "@cmp/shared/localized";
import { ModalButton } from "@/components/ui/modal-button";

/** Opens a sent newsletter to read it as subscribers did (the API cleaned editor HTML before saving it). */
export function NewsletterPreviewButton({ subject, body }: { subject: string; body: string }) {
  return (
    <ModalButton label={<><Eye className="size-4" aria-hidden /> View</>} title={subject} description="The message as it was sent." size="lg" variant="ghost">
      {() => (isRichText(body)
        ? <div className="rich-text text-body text-ink-800" dangerouslySetInnerHTML={{ __html: body }} />
        : <div className="space-y-3 text-body text-ink-800">{paragraphs(body).map((p) => <p key={p} className="whitespace-pre-line">{p}</p>)}</div>)}
    </ModalButton>
  );
}
