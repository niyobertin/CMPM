"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelDonation } from "@/app/[region]/[lang]/(site)/donate/actions";

type Props = { reference: string; token: string; label: string; failedMessage: string };

/** Lets a donor withdraw a mobile money request they no longer want to approve. */
export function CancelPaymentButton({ reference, token, label, failedMessage }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  const cancel = () =>
    startTransition(async () => {
      const status = await cancelDonation(reference, token);
      if (status === null) setError(true);
      else router.refresh();
    });

  return (
    <div className="space-y-2">
      <button type="button" onClick={cancel} disabled={pending} className="text-sm font-semibold text-ink-600 underline underline-offset-4 hover:text-ink-900 disabled:opacity-60">
        {label}
      </button>
      {error && <p role="alert" className="text-sm text-danger">{failedMessage}</p>}
    </div>
  );
}
