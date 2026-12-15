"use client";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[var(--surface-muted)] ${className}`}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-label="Carregando conteúdo">
      <div className="flex items-center justify-between gap-4">
        <SkeletonBlock className="h-8 w-48" />
        <SkeletonBlock className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="crm-surface rounded-xl p-5 space-y-3">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-7 w-32" />
            <SkeletonBlock className="h-4 w-40" />
          </div>
        ))}
      </div>
      <div className="crm-surface rounded-xl p-5 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <SkeletonBlock key={i} className="h-11 w-full" />
        ))}
      </div>
    </div>
  );
}
