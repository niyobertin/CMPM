"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LinkForm, SignInForm, SignUpForm } from "./auth-forms";

type Mode = "signIn" | "signUp" | "reset" | "link";
type Props = { t: Dictionary["portal"]; locale: string; notice?: string };

/** Signed-out portal: Google, then tabs for signing in or creating an account. */
export function AccountPanel({ t, locale, notice }: Props) {
  const [mode, setMode] = useState<Mode>("signIn");
  return (
    <div className="space-y-5">
      {notice && <p role="alert" className="rounded-lg bg-accent-500/10 px-3 py-2 text-sm text-accent-700">{notice}</p>}
      <a href={`/${locale}/sponsor/my/google`} className="flex w-full items-center justify-center gap-3 rounded-lg border-2 border-ink-200 bg-white px-4 py-3 font-semibold text-ink-800 transition-colors hover:border-ink-300 hover:bg-ink-50">
        <GoogleMark /> {t.google}
      </a>
      <p className="flex items-center gap-3 text-xs font-semibold text-ink-400 uppercase before:h-px before:flex-1 before:bg-ink-100 after:h-px after:flex-1 after:bg-ink-100">{t.or}</p>
      {(mode === "signIn" || mode === "signUp") && <Tabs mode={mode} setMode={setMode} t={t} />}
      {mode === "signIn" && <SignInForm t={t} locale={locale} onForgot={() => setMode("reset")} onLink={() => setMode("link")} />}
      {mode === "signUp" && <SignUpForm t={t} />}
      {(mode === "reset" || mode === "link") && <LinkForm kind={mode} t={t} onBack={() => setMode("signIn")} />}
    </div>
  );
}

function Tabs({ mode, setMode, t }: { mode: Mode; setMode: (mode: Mode) => void; t: Dictionary["portal"] }) {
  const tabs: [Mode, string][] = [["signIn", t.tabSignIn], ["signUp", t.tabSignUp]];
  return (
    <div role="tablist" className="grid grid-cols-2 rounded-xl bg-sand-100 p-1">
      {tabs.map(([value, label]) => (
        <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => setMode(value)} className={cn("rounded-lg py-2 text-sm font-semibold transition-colors", mode === value ? "bg-white text-ink-900 shadow-sm" : "text-ink-600 hover:text-ink-900")}>
          {label}
        </button>
      ))}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
