"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { buttonStyles, type ButtonSize, type ButtonVariant } from "./button";

type GoBackButtonProps = { label: string; variant?: ButtonVariant; size?: ButtonSize; /** Where to go when there is no earlier page (the link was opened in a new tab). */ fallbackHref: string };

/** Returns to the page the visitor came from; opened directly, it goes to `fallbackHref` instead. */
export function GoBackButton({ label, fallbackHref, variant = "primary", size }: GoBackButtonProps) {
  const router = useRouter();
  const goBack = () => (window.history.length > 1 ? router.back() : router.push(fallbackHref));
  return (
    <button type="button" onClick={goBack} className={buttonStyles({ variant, size })}>
      <ArrowLeft className="size-4" aria-hidden /> {label}
    </button>
  );
}
