"use client";

import type { ComponentProps, ReactNode } from "react";
import { ModalButton } from "@/components/ui/modal-button";
import type { ButtonVariant } from "@/components/ui/button";
import { EntryForm } from "./entry-form";

type Props = Omit<ComponentProps<typeof EntryForm>, "onDone"> & { label: ReactNode; title: string; ariaLabel?: string; variant?: ButtonVariant };

/** Opens the multilingual editor in a large modal (create or edit). */
export function EntryModalButton({ label, title, ariaLabel, variant, ...formProps }: Props) {
  return (
    <ModalButton label={label} title={title} ariaLabel={ariaLabel} size="xl" variant={variant} description="Written in your website language. Change it under Publishing to add a translation.">
      {(close) => <EntryForm {...formProps} onDone={close} />}
    </ModalButton>
  );
}
