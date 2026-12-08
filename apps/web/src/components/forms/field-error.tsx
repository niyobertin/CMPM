import { CircleAlert } from "lucide-react";

/** Error text under a field; link it with aria-describedby={`${name}-error`}. */
export function FieldError({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${name}-error`} role="alert" className="mt-1 flex items-center gap-1 text-sm font-medium text-danger">
      <CircleAlert className="size-3.5 shrink-0" aria-hidden /> {message}
    </p>
  );
}
