"use client";

import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { toast } from "./toast-store";

export type ShareLabels = { share: string; copyLink: string; copied: string };

type ShareLinksProps = {
  message: string;
  labels: ShareLabels;
  /** Path to share without the language, e.g. "/donate?purpose=campaign&campaign=roofs". Defaults to the current page. */
  path?: string;
  /** Text shown before the buttons. */
  title?: string;
  /** "icon" shows round icon buttons only, for tight spots such as cards. */
  look?: "full" | "icon";
  className?: string;
};

const looks = {
  full: "inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition hover:border-brand-500",
  icon: "inline-flex size-10 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-700 transition hover:border-brand-500 hover:text-brand-700",
};

const noSubscribe = () => () => {};
/** Known only in the browser; the server snapshot is false so hydration matches. */
const hasNativeShare = () => "share" in navigator;

/** Full link in the visitor's language: the given path, or the current page without its #anchor. */
function useShareUrl(path?: string) {
  const { lang } = useParams<{ lang?: string }>();
  return () => (path ? new URL(`${lang ? `/${lang}` : ""}${path}`, window.location.origin).href : window.location.href.split("#")[0]);
}

/** Shares a link: the phone's own share sheet when there is one, WhatsApp, Facebook, and copy link. */
export function ShareLinks({ message, labels, path, title, look = "full", className }: ShareLinksProps) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noSubscribe, hasNativeShare, () => false);
  const shareUrl = useShareUrl(path);
  const style = looks[look];
  const text = (label: string) => (look === "full" ? label : <span className="sr-only">{label}</span>);

  async function handleCopy() {
    await navigator.clipboard.writeText(shareUrl());
    setCopied(true);
    toast.success(labels.copied);
    setTimeout(() => setCopied(false), 2500);
  }

  const open = (url: string) => window.open(url, "_blank", "noopener");
  const handleWhatsApp = () => open(`https://wa.me/?text=${encodeURIComponent(`${message} ${shareUrl()}`)}`);
  const handleFacebook = () => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl())}`);
  const handleNativeShare = () => navigator.share({ text: message, url: shareUrl() }).catch(() => undefined);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {title && <span className="text-sm font-semibold text-ink-700">{title}</span>}
      {canShare && <button type="button" onClick={handleNativeShare} className={style} title={labels.share}><Share2 className="size-4" aria-hidden /> {text(labels.share)}</button>}
      <button type="button" onClick={handleWhatsApp} className={style} title="WhatsApp"><MessageCircle className="size-4" aria-hidden /> {text("WhatsApp")}</button>
      <button type="button" onClick={handleFacebook} className={style} title="Facebook"><FacebookMark /> {text("Facebook")}</button>
      <button type="button" onClick={handleCopy} className={style} title={labels.copyLink} aria-live="polite">
        {copied ? <Check className="size-4 text-success" aria-hidden /> : <Link2 className="size-4" aria-hidden />} {text(copied ? labels.copied : labels.copyLink)}
      </button>
    </div>
  );
}

/** Facebook's "f" (lucide no longer ships brand icons). */
function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M14 8.5V6.8c0-.8.5-1.3 1.4-1.3H17V2.2C16.4 2.1 15.3 2 14.3 2 11.8 2 10 3.6 10 6.4v2.1H7.3v3.7H10V22h4v-9.8h2.8l.5-3.7H14Z" />
    </svg>
  );
}
