import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { SponsoredChild } from "@/lib/sponsor-session";

type ChildLettersProps = { letters: SponsoredChild["letters"]; t: Dictionary["portal"]; locale: Locale };

/** The sponsor's recent letters to one child and whether each was delivered. */
export function ChildLetters({ letters, t, locale }: ChildLettersProps) {
  if (letters.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-ink-700">{t.yourLetters}</h4>
      <ul className="space-y-1 text-sm">
        {letters.map((letter) => (
          <li key={letter.id} className="flex items-center gap-2">
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", letter.status === "delivered" ? "bg-success/10 text-success" : "bg-ink-100 text-ink-600")}>
              {letter.status === "delivered" ? t.letterDelivered : t.letterSentStatus}
            </span>
            <span className="min-w-0 flex-1 truncate">{letter.subject}</span>
            <span className="text-xs text-ink-500">{formatDate(letter.createdAt, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
