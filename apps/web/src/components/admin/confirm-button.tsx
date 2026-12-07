"use client";

import { buttonStyles, type ButtonVariant } from "@/components/ui/button";

type ConfirmButtonProps = {
  message: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
};

/** Submit button that asks for confirmation first (for deletes and other irreversible actions). */
export function ConfirmButton({ message, children, variant = "ghost", className, formAction }: ConfirmButtonProps) {
  return (
    <button
      type="submit"
      formAction={formAction}
      className={buttonStyles({ variant, size: "sm", className })}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
