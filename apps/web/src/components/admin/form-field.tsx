import type { ReactNode } from "react";
import { FieldError } from "@/components/forms/field-error";
import { helpClass, labelClass } from "./controls";

type FormFieldProps = { name: string; label: string; error?: string; help?: string; required?: boolean; children: ReactNode; className?: string };

/** Label, control, help text and inline error for one dashboard field. Give the control id={name}. */
export function FormField({ name, label, error, help, required, children, className }: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={name} className={labelClass}>
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children}
      {help && !error && <p className={helpClass}>{help}</p>}
      <FieldError name={name} message={error} />
    </div>
  );
}

/** Props that link an input to its FormField error. */
export function fieldAria(name: string, error?: string) {
  return { id: name, name, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${name}-error` : undefined };
}
