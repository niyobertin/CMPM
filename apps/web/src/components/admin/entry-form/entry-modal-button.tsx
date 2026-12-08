"use client";

import type { ComponentProps, ReactNode } from "react";
import { ModalButton } from "@/components/ui/modal-button";
import type { ButtonVariant } from "@/components/ui/button";
import { EntryForm } from "./entry-form";

type Props = Omit<ComponentProps<typeof EntryForm>, "onDone"> & { label: ReactNode; title: string; variant?: ButtonVariant };

/** Opens the multilingual editor in a large modal (create or edit). */
export function EntryModalButton({ label, title, variant, ...formProps }: Props) {
  return (
    <ModalButton label={label} title={title} size="xl" variant={variant} description="Write it in English first; add French, Swahili and Kinyarwanda from the language tabs.">
      {(close) => <EntryForm {...formProps} onDone={close} />}
    </ModalButton>
  );
}
