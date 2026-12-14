import { Bone, SkeletonScreen, TextLines } from "@/components/ui/skeleton";
import { Section } from "@/components/ui/layout";

/** Loading shapes for public pages that wait for data, each laid out like the page that replaces it. */

/** A child's page: photo and story on the left, funding card on the right. */
export function ChildProfileSkeleton() {
  return (
    <SkeletonScreen label={null}>
      <Section tone="sand">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <Bone className="aspect-[4/5] w-full rounded-3xl" />
            <TextLines lines={4} />
          </div>
          <div className="space-y-6 rounded-3xl bg-white p-6 shadow-card sm:p-8">
            <Bone className="h-9 w-3/4" />
            <div className="space-y-2"><Bone className="h-3 w-28" /><Bone className="h-8 w-32" /><Bone className="h-3 w-40" /></div>
            <Bone className="h-12 w-full rounded-xl" />
            <div className="flex gap-2">{[0, 1, 2].map((i) => <Bone key={i} className="size-10 rounded-full" />)}</div>
          </div>
        </div>
      </Section>
    </SkeletonScreen>
  );
}

/** The home sponsorship section: heading, intro and a row of child cards. */
export function SponsorStudentsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <SkeletonScreen label={null}>
      <div className="mx-auto mb-10 max-w-2xl space-y-4 text-center">
        <Bone className="mx-auto h-9 w-3/4" />
        <TextLines lines={2} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-ink-100 bg-white p-3">
            <Bone className="aspect-[4/3] w-full rounded-xl" />
            <div className="space-y-2 p-2">
              <Bone className="h-5 w-2/3" />
              <Bone className="h-3 w-1/2" />
              <Bone className="h-4 w-24" />
              <Bone className="h-11 w-full rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

/** A receipt: letterhead, details table and total. */
export function ReceiptSkeleton() {
  return (
    <SkeletonScreen label={null} className="mx-auto max-w-2xl rounded-2xl border border-ink-100 bg-white p-6 shadow-card sm:p-10">
      <div className="flex items-start justify-between gap-6">
        <Bone className="h-10 w-40" />
        <div className="space-y-2"><Bone className="h-4 w-32" /><Bone className="h-3 w-24" /></div>
      </div>
      <div className="my-8 space-y-4 border-y border-ink-100 py-6">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="flex justify-between gap-6"><Bone className="h-4 w-28" /><Bone className="h-4 w-40" /></div>)}
      </div>
      <div className="flex justify-between"><Bone className="h-6 w-24" /><Bone className="h-6 w-36" /></div>
    </SkeletonScreen>
  );
}

/** The thank-you card: tick, heading, amount and the buttons. */
export function ThankYouSkeleton() {
  return (
    <SkeletonScreen label={null} className="mx-auto flex max-w-xl flex-col items-center rounded-3xl bg-white p-8 text-center shadow-card">
      <Bone className="size-16 rounded-full" />
      <Bone className="mt-6 h-8 w-3/4" />
      <TextLines lines={2} className="mt-4 w-full" />
      <Bone className="mt-6 h-10 w-40" />
      <div className="mt-8 flex gap-3"><Bone className="h-11 w-36" /><Bone className="h-11 w-36" /></div>
    </SkeletonScreen>
  );
}

/** A sign-in style card (password reset). */
export function AuthFormSkeleton() {
  return (
    <SkeletonScreen label={null} className="grid min-h-screen place-items-center bg-sand-50 px-4">
      <div className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow-card">
        <Bone className="mx-auto h-10 w-44" />
        <Bone className="h-7 w-2/3" />
        <TextLines lines={2} />
        {[0, 1].map((i) => <div key={i} className="space-y-2"><Bone className="h-3.5 w-24" /><Bone className="h-12 w-full" /></div>)}
        <Bone className="h-12 w-full" />
      </div>
    </SkeletonScreen>
  );
}

/** The yearly statement: heading, sponsor details and the gift table. */
export function StatementSkeleton() {
  return (
    <SkeletonScreen label={null} className="mx-auto min-h-screen max-w-3xl bg-white px-6 py-10">
      <div className="flex justify-between"><Bone className="h-10 w-44" /><Bone className="h-10 w-28" /></div>
      <Bone className="mt-10 h-8 w-2/3" />
      <TextLines lines={2} className="mt-4 max-w-md" />
      <div className="mt-8 divide-y divide-ink-100 rounded-xl border border-ink-100">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="flex gap-6 p-4"><Bone className="h-4 w-24" /><Bone className="h-4 flex-1" /><Bone className="h-4 w-24" /></div>)}
      </div>
    </SkeletonScreen>
  );
}
