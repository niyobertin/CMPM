"use client";

import { imageUpload } from "@cmp/shared/uploads";
import { prepareImage, uploadFailedMessage } from "@/lib/prepare-image";
import { UploadHint } from "@/components/admin/upload-hint";
import { Camera, Loader2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { uploadStudentPhotoAction } from "../actions";
import { toast } from "@/components/ui/toast-store";

/** Photo goes straight to Cloudinary through the API (resized, location data removed). */
export function PhotoUpload({ id, code, photoUrl, name, buttonOnly }: { id: string; code: string; photoUrl: string | null; name: string; /** Just the "Change photo" button, for compact headers. */ buttonOnly?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const upload = (file: File) => {
    setError("");
    startTransition(async () => {
      const prepared = await prepareImage(file);
      if ("error" in prepared) return setError(prepared.error);
      const form = new FormData();
      form.set("file", prepared.file);
      const result = await uploadStudentPhotoAction(id, code, form).catch(() => ({ ok: false, message: uploadFailedMessage }));
      if (!result.ok) return setError(result.message ?? uploadFailedMessage);
      toast.success("Photo saved.");
    });
  };
  return (
    <div className={buttonOnly ? undefined : "space-y-3"}>
      {!buttonOnly && <div className="relative aspect-square overflow-hidden rounded-2xl bg-brand-50">
        {photoUrl ? <Image src={photoUrl} alt={name} fill sizes="320px" className="object-cover" /> : <span className="absolute inset-0 grid place-items-center text-body text-ink-400">No photo yet</span>}
      </div>}
      <label className={buttonStyles({ variant: "outline", size: "sm", className: buttonOnly ? "cursor-pointer" : "w-full cursor-pointer" })}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
        {pending ? "Uploading…" : buttonOnly ? "Change photo" : photoUrl ? "Change photo" : "Upload photo"}
        <input type="file" accept={imageUpload.accept} className="sr-only" disabled={pending}
          onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); e.target.value = ""; }} />
      </label>
      {!buttonOnly && <UploadHint className="text-center" />}
      {error && <p role="alert" className="text-caption font-semibold text-danger">{error}</p>}
    </div>
  );
}
