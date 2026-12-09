"use client";

import { CheckCircle2 } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import { localeNames, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Field, inputStyles } from "@/components/forms/field";
import { rules, useInlineValidation, type Rules } from "@/components/forms/inline-validation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { changePassword, updateProfile, type ProfileState } from "./profile-actions";

type T = Dictionary["portal"];
type Action = (state: ProfileState, form: FormData) => Promise<ProfileState>;

/** Server action + inline validation, with server field errors shown in our own translated words. */
function useProfileForm(action: Action, fieldRules: Rules, messages: Record<string, string>) {
  const [state, run, pending] = useActionState<ProfileState, FormData>(action, { status: "idle" });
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

function Result({ state, saved, problems }: { state: ProfileState; saved: string; problems: Partial<Record<ProfileState["status"], string>> }) {
  if (state.status === "saved") return <p role="status" className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-body font-medium text-success"><CheckCircle2 className="size-4" aria-hidden /> {saved}</p>;
  const problem = problems[state.status];
  return problem ? <p role="alert" className="rounded-lg bg-danger/5 px-3 py-2 text-body font-medium text-danger">{problem}</p> : null;
}

type ProfileFormProps = { name: string; email: string; language: string; t: T };

export function ProfileForm({ name, email, language, t }: ProfileFormProps) {
  const { state, pending, errors, formProps } = useProfileForm(updateProfile, { name: rules.minLength(2, t.nameRequired) }, { name: t.nameRequired });
  const options = locales.map((locale: Locale) => ({ value: locale, label: localeNames[locale] }));
  return (
    <form {...formProps} className="space-y-4">
      <Field label={t.nameLabel} name="name" autoComplete="name" defaultValue={name} error={errors.name} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="profile-email" className="text-sm font-semibold text-ink-800">{t.emailLabel}</label>
        <input id="profile-email" value={email} readOnly className={`${inputStyles} bg-ink-50 text-ink-600`} aria-describedby="profile-email-hint" />
        <p id="profile-email-hint" className="text-caption text-ink-500">{t.emailLocked}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="profile-language" className="text-sm font-semibold text-ink-800">{t.languageLabel}</label>
        <Select tone="site" id="profile-language" name="locale" defaultValue={language} options={options} aria-describedby="profile-language-hint" />
        <p id="profile-language-hint" className="text-caption text-ink-500">{t.languageHint}</p>
      </div>
      <Result state={state} saved={t.profileSaved} problems={{ error: t.error }} />
      <Button type="submit" disabled={pending}>{t.saveChanges}</Button>
    </form>
  );
}

type PasswordFormProps = { hasPassword: boolean; t: T };

export function PasswordForm({ hasPassword, t }: PasswordFormProps) {
  const fieldRules: Rules = {
    ...(hasPassword ? { current: rules.required(t.passwordRequired) } : {}),
    password: rules.minLength(10, t.passwordShort),
    confirm: (value, form) => (value === form.get("password") ? null : t.passwordMismatch),
  };
  const { state, pending, errors, formProps } = useProfileForm(changePassword, fieldRules, { password: t.passwordShort, confirm: t.passwordMismatch });
  return (
    <form key={state.status === "saved" ? "saved" : "form"} {...formProps} className="space-y-4">
      {hasPassword && <Field label={t.currentPassword} name="current" type="password" autoComplete="current-password" error={errors.current} />}
      <Field label={t.newPassword} name="password" type="password" autoComplete="new-password" error={errors.password} aria-describedby="password-hint" />
      <p id="password-hint" className="-mt-2 text-caption text-ink-500">{t.passwordHint}</p>
      <Field label={t.confirmPassword} name="confirm" type="password" autoComplete="new-password" error={errors.confirm} />
      <Result state={state} saved={t.passwordSaved} problems={{ wrongPassword: t.currentWrong, error: t.error }} />
      <Button type="submit" disabled={pending}>{hasPassword ? t.changePassword : t.setPassword}</Button>
    </form>
  );
}
