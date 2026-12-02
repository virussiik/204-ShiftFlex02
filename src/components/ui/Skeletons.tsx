export function JobCardSkeleton() {
  return (
    <div className="sf-surface rounded-2xl p-5 animate-pulse space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)]" />
          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-[var(--bg-elevated)]" />
            <div className="h-2.5 w-20 rounded bg-[var(--bg-elevated)]" />
          </div>
        </div>
        <div className="h-6 w-20 rounded-full bg-[var(--bg-elevated)]" />
      </div>
      <div className="h-5 w-3/4 rounded bg-[var(--bg-elevated)]" />
      <div className="h-4 w-full rounded bg-[var(--bg-elevated)]" />
      <div className="flex items-center justify-between pt-2">
        <div className="h-7 w-24 rounded-lg bg-[var(--bg-elevated)]" />
        <div className="h-9 w-28 rounded-xl bg-[var(--bg-elevated)]" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="sf-surface rounded-2xl p-5 h-28" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 sf-surface rounded-2xl h-72" />
        <div className="sf-surface rounded-2xl h-72" />
      </div>
    </div>
  );
}
