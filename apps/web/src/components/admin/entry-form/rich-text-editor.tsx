"use client";

import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { isRichText, paragraphs } from "@cmp/shared/localized";
import { cn } from "@/lib/cn";
import { LinkDialog } from "./link-dialog";

type RichTextEditorProps = {
  id?: string;
  name: string;
  defaultValue: string;
  lang: string;
  label?: string;
  invalid?: boolean;
  describedBy?: string;
};

/** Old entries hold plain text with blank lines between paragraphs: turn that into HTML once. */
function toHtml(value: string): string {
  if (!value || isRichText(value)) return value;
  const escape = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return paragraphs(value)
    .map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/**
 * Formatted text (headings, bold, lists, links, quotes). The HTML goes in a hidden input so the
 * form submits it like any other field; an empty editor submits "" so "required" still works.
 */
export function RichTextEditor({
  id,
  name,
  defaultValue,
  lang,
  label,
  invalid,
  describedBy,
}: RichTextEditorProps) {
  const hidden = useRef<HTMLInputElement>(null);
  const [initial] = useState(() => toHtml(defaultValue));
  // Held in state: React would reset an uncontrolled hidden input to its first value on every re-render.
  const [html, setHtml] = useState(initial);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
    ],
    content: initial,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        lang,
        role: "textbox",
        "aria-multiline": "true",
        ...(label ? { "aria-label": label } : {}),
        ...(invalid ? { "aria-invalid": "true" } : {}),
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        class: "rich-text min-h-64 px-3 py-3 focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => {
      const next = editor.isEmpty ? "" : editor.getHTML();
      setHtml(next);
      if (!hidden.current) return;
      hidden.current.value = next; // so the form's validation sees it right away
      hidden.current.dispatchEvent(new Event("input", { bubbles: true }));
    },
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-white shadow-xs focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/30",
        invalid ? "border-danger" : "border-ink-200",
      )}
    >
      <input
        ref={hidden}
        type="hidden"
        name={name}
        value={html}
        data-locale={lang}
      />
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

type Tool = {
  label: string;
  icon: LucideIcon;
  run: (e: Editor, openLink: () => void) => void;
  active?: (e: Editor) => boolean;
};

const tools: Tool[] = [
  {
    label: "Heading",
    icon: Heading2,
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    active: (e) => e.isActive("heading", { level: 2 }),
  },
  {
    label: "Subheading",
    icon: Heading3,
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    active: (e) => e.isActive("heading", { level: 3 }),
  },
  {
    label: "Bold",
    icon: Bold,
    run: (e) => e.chain().focus().toggleBold().run(),
    active: (e) => e.isActive("bold"),
  },
  {
    label: "Italic",
    icon: Italic,
    run: (e) => e.chain().focus().toggleItalic().run(),
    active: (e) => e.isActive("italic"),
  },
  {
    label: "Bulleted list",
    icon: List,
    run: (e) => e.chain().focus().toggleBulletList().run(),
    active: (e) => e.isActive("bulletList"),
  },
  {
    label: "Numbered list",
    icon: ListOrdered,
    run: (e) => e.chain().focus().toggleOrderedList().run(),
    active: (e) => e.isActive("orderedList"),
  },
  {
    label: "Quote",
    icon: Quote,
    run: (e) => e.chain().focus().toggleBlockquote().run(),
    active: (e) => e.isActive("blockquote"),
  },
  {
    label: "Link",
    icon: Link2,
    run: (_e, openLink) => openLink(),
    active: (e) => e.isActive("link"),
  },
  { label: "Undo", icon: Undo2, run: (e) => e.chain().focus().undo().run() },
  { label: "Redo", icon: Redo2, run: (e) => e.chain().focus().redo().run() },
];

function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => tools.map((t) => t.active?.(e) ?? false),
  });
  const [linkOpen, setLinkOpen] = useState(false);
  return (
    <>
      <LinkDialog
        editor={editor}
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
      />
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap gap-0.5 border-b border-ink-100 bg-ink-50 p-1"
      >
        {tools.map((tool, index) => (
          <button
            key={tool.label}
            type="button"
            title={tool.label}
            aria-label={tool.label}
            aria-pressed={tool.active ? active[index] : undefined}
            onMouseDown={(e) => e.preventDefault()} // keep the cursor and selection in the text
            onClick={() => tool.run(editor, () => setLinkOpen(true))}
            className={cn(
              "grid size-8 place-items-center rounded-md text-ink-600 transition-colors hover:bg-white hover:text-ink-900",
              active[index] && "bg-white text-brand-700 shadow-xs",
            )}
          >
            <tool.icon className="size-4" aria-hidden />
          </button>
        ))}
      </div>
    </>
  );
}
