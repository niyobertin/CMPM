"use client";

import { Loader2, MailCheck } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/forms/field";
import { PasswordField } from "@/components/forms/password-field";
import { FormExtras } from "@/components/forms/form-extras";
import { rules, useInlineValidation, type Rules } from "@/components/forms/inline-validation";
import { fill } from "@/lib/fill";
import { passwordSignIn, register, requestLink, resendVerification, resetPassword, type AuthState } from "./actions";

type T = Dictionary["portal"];
type Action = (state: AuthState, form: FormData) => Promise<AuthState>;

/** Shared wiring: server action + inline validation; server field errors are shown with our translated messages. */
function useAuthForm(action: Action, fieldRules: Rules, messages: Record<string, string>) {
  const [state, run, pending] = useActionState<AuthState, FormData>(action, { status: "idle" });
  const serverErrors = state.fields ? Object.fromEntries(state.fields.map((name) => [name, messages[name] ?? ""])) : undefined;
  const { errors, formProps, validateAll } = useInlineValidation(fieldRules, serverErrors);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  };
  return { state, pending, errors, formProps: { ...formProps, onSubmit } };
}

function Problem({ state, t }: { state: AuthState; t: T }) {
  const message = { deactivated: t.error, wrongPassword: t.wrongPassword, unverified: t.unverified, expired: t.expired, error: t.error }[state.status as "wrongPassword"];
  return message ? <p role="alert" className="rounded-lg bg-danger/5 px-3 py-2 text-sm font-medium text-danger">{message}</p> : null;
}

export function Sent({ children }: { children: React.ReactNode }) {
  return <p role="status" className="flex items-start gap-3 rounded-2xl bg-brand-50 p-5 text-brand-800"><MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden /> {children}</p>;
}

export const LinkButton = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="text-sm font-semibold text-brand-700 hover:underline">{children}</button>
);

/** The eye button's labels, from the portal dictionary. */
const eye = (t: T) => ({ showLabel: t.showPassword, hideLabel: t.hidePassword });

export function SignInForm({ t, locale, onForgot }: { t: T; locale: string; onForgot: () => void }) {
  const { state, pending, errors, formProps } = useAuthForm(passwordSignIn, { email: rules.email(t.invalidEmail), password: rules.required(t.passwordRequired) }, { email: t.invalidEmail });
  return (
    <div className="space-y-4">
    <form {...formProps} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      <Field label={t.emailLabel} name="email" type="email" autoComplete="email" defaultValue={state.email} error={errors.email} />
      <PasswordField label={t.passwordLabel} autoComplete="current-password" error={errors.password} {...eye(t)} action={<LinkButton onClick={onForgot}>{t.forgot}</LinkButton>} />
      <Problem state={state} t={t} />
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full">
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t.signIn}
      </Button>
    </form>
    {state.status === "unverified" && <ResendVerification t={t} locale={locale} email={state.email ?? ""} />}
    </div>
  );
}

function ResendVerification({ t, locale, email }: { t: T; locale: string; email: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(resendVerification, { status: "idle" });
  if (state.status === "sent") return <Sent>{t.ledger.resent}</Sent>;
  return (
    <form action={action}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="email" value={email} />
      <Button type="submit" variant="outline" disabled={pending} aria-busy={pending} className="w-full">
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t.ledger.resend}
      </Button>
    </form>
  );
}

export function SignUpForm({ t }: { t: T }) {
  const messages = { name: t.nameRequired, email: t.invalidEmail, password: t.passwordShort };
  const { state, pending, errors, formProps } = useAuthForm(register, { name: rules.minLength(2, t.nameRequired), email: rules.email(t.invalidEmail), password: rules.minLength(10, t.passwordShort) }, messages);
  if (state.status === "sent") return <Sent>{fill(t.signUpSent, { email: state.email ?? "" })}</Sent>;
  return (
    <form {...formProps} className="relative space-y-5">
      <FormExtras />
      <Field label={t.nameLabel} name="name" autoComplete="name" error={errors.name} />
      <Field label={t.emailLabel} name="email" type="email" autoComplete="email" error={errors.email} />
      <PasswordField label={t.passwordLabel} autoComplete="new-password" error={errors.password} hint={t.passwordHint} {...eye(t)} />
      <Problem state={state} t={t} />
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full">
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t.signUp}
      </Button>
    </form>
  );
}

/** "Forgot password": email a reset link. */
export function LinkForm({ t, onBack }: { t: T; onBack: () => void }) {
  const { state, pending, errors, formProps } = useAuthForm(requestLink, { email: rules.email(t.invalidEmail) }, { email: t.invalidEmail });
  return (
    <div className="space-y-5">
      {state.status === "sent" ? <Sent>{t.sent}</Sent> : (
        <form {...formProps} className="relative space-y-4">
          <FormExtras />
          <input type="hidden" name="kind" value="reset" />
          <Field label={t.emailLabel} name="email" type="email" autoComplete="email" error={errors.email} />
          <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full">
            {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {t.sendReset}
          </Button>
        </form>
      )}
      <LinkButton onClick={onBack}>{t.backToSignIn}</LinkButton>
    </div>
  );
}

export function ResetForm({ token, t, locale }: { token: string; t: T; locale: string }) {
  const { state, pending, errors, formProps } = useAuthForm(resetPassword, { password: rules.minLength(10, t.passwordShort) }, { password: t.passwordShort });
  return (
    <form {...formProps} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      <PasswordField label={t.passwordLabel} autoComplete="new-password" error={errors.password} hint={t.passwordHint} {...eye(t)} />
      <Problem state={state} t={t} />
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full">
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t.resetButton}
      </Button>
    </form>
  );
}
