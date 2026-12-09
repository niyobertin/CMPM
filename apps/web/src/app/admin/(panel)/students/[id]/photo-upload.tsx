"use client";

import { imageUpload, imageUploadProblem } from "@cmp/shared/uploads";
import { UploadHint } from "@/components/admin/upload-hint";
import { Camera, Loader2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { uploadStudentPhotoAction } from "../actions";

/** Photo goes straight to Cloudinary through the API (resized, location data removed). */
export function PhotoUpload({ id, code, photoUrl, name }: { id: string; code: string; photoUrl: string | null; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const upload = (file: File) => {
    const form = new FormData();
    const problem = imageUploadProblem(file);
    if (problem) return setError(problem);
    form.set("file", file);
    setError("");
    startTransition(async () => {
      const result = await uploadStudentPhotoAction(id, code, form);
      if (!result.ok) setError(result.message ?? "Upload failed.");
    });
  };
  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-brand-50">
        {photoUrl ? <Image src={photoUrl} alt={name} fill sizes="320px" className="object-cover" /> : <span className="absolute inset-0 grid place-items-center text-body text-ink-400">No photo yet</span>}
      </div>
      <label className={buttonStyles({ variant: "outline", size: "sm", className: "w-full cursor-pointer" })}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
        {pending ? "Uploading…" : photoUrl ? "Change photo" : "Upload photo"}
        <input type="file" accept={imageUpload.accept} className="sr-only" disabled={pending}
          onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); e.target.value = ""; }} />
      </label>
      <UploadHint className="text-center" />
      {error && <p role="alert" className="text-caption font-semibold text-danger">{error}</p>}
    </div>
  );
}
