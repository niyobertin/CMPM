/** Grey placeholders shown while the dashboard streams in. */
export function SidebarSkeleton() {
  return <aside aria-hidden className="fixed inset-y-0 left-0 z-40 hidden w-72 bg-ink-900 lg:block" />;
}

export function TopBarSkeleton() {
  return <div aria-hidden className="sticky top-0 z-20 h-20 border-b border-ink-100 bg-white" />;
}

export function PageSkeleton() {
  return (
    <div aria-busy className="animate-pulse space-y-6">
      <div className="h-10 w-64 rounded-xl bg-ink-100" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-28 rounded-2xl bg-white shadow-card" />
        ))}
      </div>
      <div className="h-96 rounded-2xl bg-white shadow-card" />
    </div>
  );
}
