"use client";

import { Check, Copy, Mail, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { buttonStyles } from "@/components/ui/button";

/** WhatsApp, Facebook, email and copy-link for a child's page (no tracking scripts). */
export function ShareButtons({ url, text, t }: { url: string; text: string; t: Dictionary["child"] }) {
  const [copied, setCopied] = useState(false);
  const encoded = encodeURIComponent(url);
  const links = [
    { label: t.whatsapp, href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, icon: MessageCircle },
    { label: t.facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`, icon: Share2 },
    { label: t.email, href: `mailto:?subject=${encodeURIComponent(text)}&body=${encoded}`, icon: Mail },
  ];
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-ink-700">{t.share}</p>
      <div className="flex flex-wrap gap-2">
        {links.map(({ label, href, icon: Icon }) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", size: "sm" })}>
            <Icon className="size-4" aria-hidden /> {label}
          </a>
        ))}
        <button type="button" onClick={copy} className={buttonStyles({ variant: "ghost", size: "sm" })}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? t.copied : t.copy}
        </button>
      </div>
    </div>
  );
}
