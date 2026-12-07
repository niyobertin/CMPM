"use client";

import { CheckCircle2, Mail } from "lucide-react";
import { motion } from "motion/react";
import { useActionState } from "react";
import { subscribeToNewsletter, type SubscribeState } from "@/actions/newsletter";
import { Button } from "@/components/ui/button";
import { FormExtras } from "./form-extras";

export type NewsletterLabels = {
  emailPlaceholder: string;
  subscribe: string;
  subscribed: string;
  invalidEmail: string;
};

const initialState: SubscribeState = { status: "idle" };

/** Email sign-up for the footer band. */
export function NewsletterForm({ labels }: { labels: NewsletterLabels }) {
  const [state, formAction, isPending] = useActionState(subscribeToNewsletter, initialState);

  if (state.status === "success") {
    return (
      <motion.p role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 font-semibold text-white">
        <CheckCircle2 className="size-5 text-brand-300" aria-hidden /> {labels.subscribed}
      </motion.p>
    );
  }

  return (
    <form action={formAction} className="relative w-full" noValidate>
      <FormExtras />
      {/* Input and button share one rounded pill so the footer stays compact. */}
      <div className="flex rounded-lg border border-white/20 bg-white/10 p-1 focus-within:border-white focus-within:ring-2 focus-within:ring-white/30">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{labels.emailPlaceholder}</span>
          <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-200" aria-hidden />
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder={labels.emailPlaceholder}
            className="h-9 w-full bg-transparent pr-2 pl-9 text-sm text-white placeholder:text-ink-200 focus:outline-none"
          />
        </label>
        <Button type="submit" variant="donate" size="sm" disabled={isPending} className="shrink-0 rounded-md px-3">
          {labels.subscribe}
        </Button>
      </div>
      {state.status === "error" && (
        <p role="alert" className="mt-2 text-sm text-accent-100">
          {labels.invalidEmail}
        </p>
      )}
    </form>
  );
}
