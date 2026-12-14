"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { checkDonation } from "@/app/[region]/[lang]/(site)/donate/actions";

/** Re-checks a pending mobile money payment every few seconds and refreshes the page when it settles. */
export function StatusPoller({ reference, token, label }: { reference: string; token: string; label: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(async () => {
      const status = await checkDonation(reference, token);
      if (status && status !== "pending") router.refresh();
    }, 4000);
    return () => clearInterval(timer);
  }, [reference, token, router]);

  return (
    <p className="flex items-center justify-center gap-2 text-sm font-medium text-ink-600" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {label}
    </p>
  );
}
