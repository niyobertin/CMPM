import Link from "next/link";
import { LogIn } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { LocalizedLink } from "@/components/ui/localized-link";

type SignInLinksProps = { t: Dictionary["footer"] };

const linkClass = "inline-flex items-center gap-1 font-semibold hover:text-white";

/** Footer links to the sponsor portal and the staff dashboard, so nobody has to type their URLs. */
export function SignInLinks({ t }: SignInLinksProps) {
  return (
    <nav aria-label={t.signIn} className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <LocalizedLink href="/sponsor/my" className={linkClass}>
        <LogIn className="size-3.5" aria-hidden /> {t.sponsorSignIn}
      </LocalizedLink>
      {/* The dashboard is English-only and lives outside the /[lang] routes. */}
      <Link href="/admin/login" className={linkClass}>
        {t.staffLogin}
      </Link>
    </nav>
  );
}
