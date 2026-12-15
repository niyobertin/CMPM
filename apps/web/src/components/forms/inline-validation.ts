"use client";

import { checkMomoPhone } from "@cmp/shared/donations/countries";
import { useState, type FocusEvent, type FormEvent } from "react";

/** A rule returns an error message, or null when the value is fine. */
export type Rule = (value: string, form: FormData) => string | null;
export type Rules = Record<string, Rule>;

const without = (errors: Record<string, string>, name: string) => Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name));

/**
 * Inline validation: a field is checked when the user leaves it, then re-checked as they type,
 * so errors appear next to the field and disappear as soon as it is fixed.
 * Server errors (from the API) are shown until the user edits that field.
 */
export function useInlineValidation(rules: Rules, serverErrors?: Record<string, string>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [edited, setEdited] = useState<Set<string>>(new Set());

  const check = (form: HTMLFormElement, name: string) => {
    const data = new FormData(form);
    const message = rules[name]?.(String(data.get(name) ?? "").trim(), data) ?? null;
    setErrors((current) => (message ? { ...current, [name]: message } : without(current, name)));
  };

  const onBlur = (event: FocusEvent<HTMLFormElement>) => {
    const name = (event.target as unknown as HTMLInputElement).name;
    if (!name || !rules[name]) return;
    setTouched((set) => new Set(set).add(name));
    check(event.currentTarget, name);
  };

  const onInput = (event: FormEvent<HTMLFormElement>) => {
    const name = (event.target as unknown as HTMLInputElement).name;
    if (!name) return;
    setEdited((set) => new Set(set).add(name));
    if (rules[name] && (touched.has(name) || errors[name])) check(event.currentTarget, name);
  };

  /** Checks the given fields (default: every rule); focuses the first problem. Returns true when all pass. */
  const validateFields = (form: HTMLFormElement, names: string[] = Object.keys(rules)): boolean => {
    const data = new FormData(form);
    const found: Record<string, string> = {};
    for (const name of names) {
      const message = rules[name]?.(String(data.get(name) ?? "").trim(), data);
      if (message) found[name] = message;
    }
    setErrors((current) => ({ ...Object.fromEntries(Object.entries(current).filter(([key]) => !names.includes(key))), ...found }));
    setTouched((set) => new Set([...set, ...names]));
    const first = Object.keys(found)[0];
    if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus?.();
    return !first;
  };
  const validateAll = (form: HTMLFormElement) => {
    setEdited(new Set());
    return validateFields(form);
  };

  const server = Object.fromEntries(Object.entries(serverErrors ?? {}).filter(([name]) => !edited.has(name)));
  return { errors: { ...server, ...errors }, formProps: { onBlur, onInput, noValidate: true }, validateAll, validateFields };
}

/** Common rules. Messages are passed in so public forms can use translations. */
export const rules = {
  required: (message: string): Rule => (value) => (value ? null : message),
  email: (message: string, optional = false): Rule => (value) => (optional && !value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : message,
  minLength: (length: number, message: string): Rule => (value) => (value.length >= length ? null : message),
  number: (min: number, max: number, message: string, optional = false): Rule => (value) => {
    if (optional && !value) return null;
    const n = Number(value);
    return value !== "" && Number.isFinite(n) && n >= min && n <= max ? null : message;
  },
  /** A mobile money number valid for the country picked in the form's `country` field (Rwanda when there is none). */
  momoPhone: (message: string, optional = false): Rule => (value, form) => {
    if (optional && !value) return null;
    return checkMomoPhone(String(form.get("country") ?? "RW"), value).ok ? null : message;
  },
  all: (...list: Rule[]): Rule => (value, form) => list.map((rule) => rule(value, form)).find(Boolean) ?? null,
};
