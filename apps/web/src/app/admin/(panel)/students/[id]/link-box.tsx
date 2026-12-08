"use client";

import { Check, Copy, ExternalLink, MessageCircle } from "lucide-react";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";

/** The child's public sponsorship link, ready to share on WhatsApp, Facebook or by email. */
export function LinkBox({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const text = encodeURIComponent(`Help sponsor ${name}: ${url}`);
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input readOnly value={url} aria-label="Public link" className="min-w-0 flex-1 rounded-lg border border-ink-200 bg-ink-50 px-3 py-2 font-mono text-caption" onFocus={(e) => e.target.select()} />
        <button type="button" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); }} className={buttonStyles({ size: "sm" })}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", size: "sm" })}><MessageCircle className="size-4" aria-hidden /> WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", size: "sm" })}>Facebook</a>
        <a href={`mailto:?subject=${encodeURIComponent(`Sponsor ${name}`)}&body=${text}`} className={buttonStyles({ variant: "outline", size: "sm" })}>Email</a>
        <a href={url} target="_blank" className={buttonStyles({ variant: "ghost", size: "sm" })}><ExternalLink className="size-4" aria-hidden /> Open</a>
      </div>
    </div>
  );
}
