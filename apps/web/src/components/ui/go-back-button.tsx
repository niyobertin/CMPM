"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { buttonStyles } from "./button";

type GoBackButtonProps = { label: string; /** Where to go when there is no earlier page (the link was opened in a new tab). */ fallbackHref: string };

/** Returns to the page the visitor came from; opened directly, it goes to `fallbackHref` instead. */
export function GoBackButton({ label, fallbackHref }: GoBackButtonProps) {
  const router = useRouter();
  const goBack = () => (window.history.length > 1 ? router.back() : router.push(fallbackHref));
  return (
    <button type="button" onClick={goBack} className={buttonStyles({ variant: "primary" })}>
      <ArrowLeft className="size-4" aria-hidden /> {label}
    </button>
  );
}
