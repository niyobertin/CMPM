"use client";

import { useParams } from "next/navigation";

/**
 * Hidden fields every public form sends: the visitor's language, and a honeypot
 * that people never see but spam bots fill in (such submissions are dropped).
 */
export function FormExtras() {
  const { lang } = useParams<{ lang: string }>();
  return (
    <>
      <input type="hidden" name="locale" value={lang} />
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
    </>
  );
}
