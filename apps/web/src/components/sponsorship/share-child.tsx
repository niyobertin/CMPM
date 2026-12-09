"use client";

import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries";

type ShareChildProps = { message: string; t: Dictionary["child"] };

const buttonStyles = "inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition hover:border-brand-500";

const noSubscribe = () => () => {};
/** Known only in the browser; the server snapshot is false so hydration matches. */
const hasNativeShare = () => "share" in navigator;

/** Shares the page link: the phone's own share sheet when there is one, otherwise WhatsApp and copy link. */
export function ShareChild({ message, t }: ShareChildProps) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noSubscribe, hasNativeShare, () => false);
  const pageUrl = () => window.location.href.split("#")[0];

  async function handleNativeShare() {
    await navigator.share({ text: message, url: pageUrl() }).catch(() => undefined);
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(pageUrl());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function handleWhatsApp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${message} ${pageUrl()}`)}`, "_blank", "noopener");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-ink-700">{t.shareTitle}</span>
      {canShare && <button type="button" onClick={handleNativeShare} className={buttonStyles}><Share2 className="size-4" aria-hidden /> {t.share}</button>}
      <button type="button" onClick={handleWhatsApp} className={buttonStyles}><MessageCircle className="size-4" aria-hidden /> WhatsApp</button>
      <button type="button" onClick={handleCopy} className={buttonStyles} aria-live="polite">
        {copied ? <Check className="size-4 text-success" aria-hidden /> : <Link2 className="size-4" aria-hidden />} {copied ? t.copied : t.copyLink}
      </button>
    </div>
  );
}
