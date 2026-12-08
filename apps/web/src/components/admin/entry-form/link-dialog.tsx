"use client";

import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { helpClass, inputClass, labelClass } from "../controls";

type LinkDialogProps = { editor: Editor; open: boolean; onClose: () => void };

/** Add, change or remove the link on the selected text. */
export function LinkDialog({ editor, open, onClose }: LinkDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title="Link" size="sm">
      {open && <LinkForm editor={editor} onClose={onClose} />}
    </Modal>
  );
}

function LinkForm({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const current = (editor.getAttributes("link").href as string | undefined) ?? "";
  const [url, setUrl] = useState(current || "https://");
  const valid = /^(https?:\/\/\S+\.\S+|mailto:\S+@\S+|tel:\+?\d+)$/.test(url.trim());

  const apply = () => {
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
    onClose();
  };
  const remove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  };

  return (
    <div>
      <label htmlFor="link-url" className={labelClass}>Web address</label>
      <input
        id="link-url" type="url" inputMode="url" autoFocus value={url} onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && valid) { e.preventDefault(); apply(); } }}
        className={inputClass}
      />
      <p className={helpClass}>Select the words first, then add the link. Links open in a new tab.</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {current && <button type="button" onClick={remove} className={buttonStyles({ variant: "ghost", size: "sm", className: "text-danger sm:mr-auto" })}>Remove link</button>}
        <button type="button" onClick={onClose} className={buttonStyles({ variant: "outline", size: "sm" })}>Cancel</button>
        <button type="button" onClick={apply} disabled={!valid} className={buttonStyles({ size: "sm" })}>Save link</button>
      </div>
    </div>
  );
}
