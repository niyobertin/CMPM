"use client";

import { UserRound } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

type ChildPhotoProps = { src: string | null; alt: string; sizes: string; className?: string; priority?: boolean };

/** A child's photo filling its (relative) box; one consistent placeholder when it is missing or won't load. */
export function ChildPhoto({ src, alt, sizes, className = "object-cover", priority }: ChildPhotoProps) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || broken === src) return <UserRound role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt} className="absolute inset-0 m-auto size-1/2 max-h-24 max-w-24 text-brand-400" />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} onError={() => setBroken(src)} />;
}
