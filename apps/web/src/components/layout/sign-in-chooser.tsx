"use client";

import { ChevronRight, Heart, LogIn, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import { LocalizedLink } from "@/components/ui/localized-link";
import { ModalButton } from "@/components/ui/modal-button";

const optionClass = "flex items-center gap-4 rounded-xl border border-ink-200 p-4 transition hover:border-brand-400 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none";

/** The header "Sign in" button: asks whether the visitor is a sponsor or ministry staff before sending them on. */
export function SignInChooser({ t }: { t: Dictionary["nav"] }) {
  return (
    <ModalButton label={<><LogIn className="size-4 sm:hidden" aria-hidden /><span className="hidden sm:inline">{t.signIn}</span></>} ariaLabel={t.signIn} title={t.signInTitle} description={t.signInText} size="sm" variant="primary">
      {(close) => (
        <nav aria-label={t.signIn} className="grid gap-3">
          <LocalizedLink href="/sponsor/my" onClick={close} className={optionClass}>
            <Option icon={<Heart className="size-5" aria-hidden />} title={t.signInSponsor} hint={t.signInSponsorHint} />
          </LocalizedLink>
          {/* The dashboard is English-only and lives outside the /[lang] routes. */}
          <Link href="/admin/login" onClick={close} className={optionClass}>
            <Option icon={<ShieldCheck className="size-5" aria-hidden />} title={t.signInStaff} hint={t.signInStaffHint} />
          </Link>
        </nav>
      )}
    </ModalButton>
  );
}

function Option({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink-900">{title}</span>
        <span className="block text-sm text-ink-600">{hint}</span>
      </span>
      <ChevronRight className="size-4 text-ink-400" aria-hidden />
    </>
  );
}
