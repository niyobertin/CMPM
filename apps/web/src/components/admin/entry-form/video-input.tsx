"use client";

import { Loader2, Trash2, Upload } from "lucide-react";
import { useState, useTransition } from "react";
import { videoUpload, videoUploadHint } from "@cmp/shared/uploads";
import { buttonStyles } from "@/components/ui/button";
import { uploadVideo } from "@/app/admin/(panel)/media/actions";
import { helpClass, inputClass } from "../controls";
import { VideoPlayer } from "@/components/ui/video-player";

type VideoInputProps = { id: string; name: string; value: string };

/** One optional video: upload an MP4/WebM file or paste a YouTube/Vimeo/file link. */
export function VideoInput({ id, name, value }: VideoInputProps) {
  const [url, setUrl] = useState(value);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const upload = (file: File) => {
    setError("");
    if (!(videoUpload.types as readonly string[]).includes(file.type)) return setError(`Upload an ${videoUpload.formats} video.`);
    if (file.size > videoUpload.maxBytes) return setError(`This video is too large. ${videoUploadHint}`);
    startTransition(async () => {
      const form = new FormData();
      form.set("file", file);
      const result = await uploadVideo(form).catch(() => ({ ok: false as const, message: "The upload failed. Check your connection and try again." }));
      if (result.ok) setUrl(result.url);
      else setError(result.message);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input id={id} name={name} type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a video link, or upload a file" className={`${inputClass} min-w-0 flex-1`} />
        <label className={buttonStyles({ variant: "outline", size: "sm", className: "cursor-pointer" })}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
          {pending ? "Uploading…" : "Upload video"}
          <input
            type="file"
            accept={videoUpload.accept}
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = "";
            }}
          />
        </label>
        {url && (
          <button type="button" onClick={() => setUrl("")} className={buttonStyles({ variant: "ghost", size: "sm", className: "text-danger" })}>
            <Trash2 className="size-4" aria-hidden /> Remove
          </button>
        )}
      </div>
      <p className={helpClass}>{videoUploadHint}</p>
      {error && <p role="alert" className="text-caption font-semibold text-danger">{error}</p>}
      {url && <VideoPlayer src={url} title="Video preview" className="max-w-sm" />}
    </div>
  );
}
