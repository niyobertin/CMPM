import { imageUploadHint } from "@cmp/shared/uploads";
import { cn } from "@/lib/cn";

/** The accepted formats, size and number of photos, shown under every photo upload button. */
export function UploadHint({ className }: { className?: string }) {
  return <p className={cn("mt-1 text-caption text-ink-500", className)}>{imageUploadHint}</p>;
}
