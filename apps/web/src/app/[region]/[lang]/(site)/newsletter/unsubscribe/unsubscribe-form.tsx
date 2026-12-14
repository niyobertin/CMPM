"use client";

import { CheckCircle2 } from "lucide-react";
import { useActionState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { Button } from "@/components/ui/button";
import { unsubscribeAction, type UnsubscribeState } from "./actions";

export function UnsubscribeForm({ email, token, t }: { email: string; token: string; t: Dictionary["newsletter"] }) {
  const [state, action, pending] = useActionState<UnsubscribeState, FormData>(unsubscribeAction, { status: "idle" });
  if (state.status === "done") return <p role="status" className="flex items-start gap-3 text-lg"><CheckCircle2 className="mt-1 size-6 shrink-0 text-success" aria-hidden /> {t.unsubscribed}</p>;
  if (state.status === "invalid") return <p role="alert" className="text-danger">{t.invalid}</p>;
  return (
    <form action={action} className="space-y-4">
      <p className="text-lg text-ink-700">{fill(t.unsubscribeText, { email })}</p>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="token" value={token} />
      <Button type="submit" variant="outline" disabled={pending}>{t.unsubscribeButton}</Button>
    </form>
  );
}
