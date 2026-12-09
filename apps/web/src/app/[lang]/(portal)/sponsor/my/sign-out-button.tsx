"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { sponsorSignOut } from "./actions";

type SignOutButtonProps = { t: Dictionary["portal"]; locale: string; className?: string };

/** Asks "Sign out?" in a dialog before ending the session, so a stray tap doesn't sign the sponsor out. */
export function SignOutButton({ t, locale, className }: SignOutButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("flex items-center gap-3 font-medium", className)}>
        <LogOut className="size-4" aria-hidden /> {t.signOut}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.signOutTitle} size="sm">
        <p className="text-body text-ink-700">{t.signOutText}</p>
        <form action={sponsorSignOut} className="mt-6 flex flex-wrap justify-end gap-2">
          <input type="hidden" name="locale" value={locale} />
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t.cancel}</Button>
          <Button type="submit" className="bg-danger hover:bg-danger/90">{t.signOut}</Button>
        </form>
      </Modal>
    </>
  );
}
