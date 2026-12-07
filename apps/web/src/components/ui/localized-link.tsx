"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { localizeHref } from "@/lib/localize";

type LocalizedLinkProps = Omit<React.ComponentProps<typeof Link>, "href"> & { href: string };

/** `next/link` that prefixes internal paths with the current locale. */
export function LocalizedLink({ href, ...props }: LocalizedLinkProps) {
  const { lang } = useParams<{ lang: string }>();
  return <Link href={localizeHref(lang, href)} {...props} />;
}
