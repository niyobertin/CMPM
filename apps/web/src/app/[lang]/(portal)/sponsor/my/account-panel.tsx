"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { LinkButton, LinkForm, SignInForm, SignUpForm } from "./auth-forms";

type Mode = "signIn" | "signUp" | "reset" | "link";
type T = Dictionary["portal"];
type Props = { t: T; locale: string; notice?: string };

/** Title and intro for each step, so the card always says what it is for. */
function headingFor(mode: Mode, t: T): { title: string; intro: string } {
  if (mode === "signUp") return { title: t.signUpTitle, intro: t.signUpIntro };
  if (mode === "reset") return { title: t.forgot, intro: t.forgotIntro };
  if (mode === "link") return { title: t.send, intro: t.linkIntro };
  return { title: t.title, intro: t.signInIntro };
}

/** Signed-out portal card: sign in (default), create an account, or get an emailed link. */
export function AccountPanel({ t, locale, notice }: Props) {
  const [mode, setMode] = useState<Mode>("signIn");
  const { title, intro } = headingFor(mode, t);
  const isAccountForm = mode === "signIn" || mode === "signUp";
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 mb-8 text-lg leading-relaxed text-ink-600">{intro}</p>
      {notice && <p role="alert" className="mb-5 rounded-lg bg-accent-500/10 px-3 py-2 text-sm text-accent-700">{notice}</p>}
      {mode === "signIn" && <SignInForm t={t} locale={locale} onForgot={() => setMode("reset")} />}
      {mode === "signUp" && <SignUpForm t={t} />}
      {!isAccountForm && <LinkForm kind={mode} t={t} onBack={() => setMode("signIn")} />}
      {isAccountForm && <OtherWays t={t} locale={locale} onLink={() => setMode("link")} />}
      {isAccountForm && <SwitchPrompt mode={mode} t={t} setMode={setMode} />}
    </div>
  );
}

/** "or" — Google, and a passwordless email link for people who prefer it. */
function OtherWays({ t, locale, onLink }: { t: T; locale: string; onLink: () => void }) {
  return (
    <div className="mt-6 space-y-4">
      <p className="flex items-center gap-4 text-sm text-ink-400 before:h-px before:flex-1 before:bg-ink-200 after:h-px after:flex-1 after:bg-ink-200">{t.or}</p>
      <a href={`/${locale}/sponsor/my/google`} className="flex h-13 w-full items-center justify-center gap-3 rounded-lg border border-ink-200 bg-white px-4 text-lg font-semibold text-ink-800 transition-colors hover:border-ink-300 hover:bg-ink-50">
        <GoogleMark /> {t.google}
      </a>
      <p className="text-center">
        <LinkButton onClick={onLink}>{t.send}</LinkButton>
      </p>
    </div>
  );
}

/** "Don't have an account? Sign up" / "Already have an account? Sign in". */
function SwitchPrompt({ mode, t, setMode }: { mode: Mode; t: T; setMode: (mode: Mode) => void }) {
  const isSignIn = mode === "signIn";
  return (
    <p className="mt-6 border-t border-ink-100 pt-6 text-center text-lg text-ink-800">
      {isSignIn ? t.noAccount : t.haveAccount}{" "}
      <button type="button" onClick={() => setMode(isSignIn ? "signUp" : "signIn")} className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800">
        {isSignIn ? t.signUpLink : t.signIn}
      </button>
    </p>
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
