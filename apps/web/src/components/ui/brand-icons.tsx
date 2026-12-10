/** Brand marks lucide no longer ships. Sized and coloured like lucide icons (size via className, currentColor). */

type MarkProps = { className?: string };

export function FacebookMark({ className = "size-4" }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M14 8.5V6.8c0-.8.5-1.3 1.4-1.3H17V2.2C16.4 2.1 15.3 2 14.3 2 11.8 2 10 3.6 10 6.4v2.1H7.3v3.7H10V22h4v-9.8h2.8l.5-3.7H14Z" />
    </svg>
  );
}

export function InstagramMark({ className = "size-4" }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}
