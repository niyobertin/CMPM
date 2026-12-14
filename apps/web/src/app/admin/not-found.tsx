import { Compass } from "lucide-react";
import { GoBackButton } from "@/components/ui/go-back-button";

export const metadata = { title: "Page not found" };

/** Shown when a dashboard page or record does not exist (wrong link, deleted item, or no access to it). */
export default function AdminNotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 py-16 text-center">
      <div className="max-w-md">
        <div aria-hidden className="mx-auto grid size-20 place-items-center rounded-full bg-accent-50">
          <Compass className="size-10 text-accent-600" strokeWidth={1.5} />
        </div>
        <p className="mt-6 font-display text-5xl font-semibold text-brand-700">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink-900">This page could not be found</h1>
        <p className="mt-3 text-ink-600">The link may be out of date, or the item may have been removed. Go back to where you were.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <GoBackButton label="Go back" fallbackHref="/admin" />
        </div>
      </div>
    </main>
  );
}
