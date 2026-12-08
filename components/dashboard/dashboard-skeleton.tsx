import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-6 lg:px-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-line/80 bg-surface p-4 shadow-card sm:p-5"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="size-7 rounded-full" />
              <Skeleton className="h-2.5 w-20" />
            </div>
            <div className="mt-5 space-y-2">
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-2.5 w-32" />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-card">
        <div className="flex items-end justify-between border-b border-line/70 px-5 pb-4 pt-5">
          <div className="space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-2.5 w-36" />
          </div>
          <Skeleton className="h-7 w-20 rounded-full" />
        </div>
        <div className="flex items-center gap-2 border-b border-line/70 px-5 py-3">
          <Skeleton className="h-9 w-64 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
        <div className="h-9 border-b border-line/70 bg-canvas-deep/25" />
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="flex h-[62px] items-center gap-8 border-b border-line/60 px-5 last:border-0"
          >
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="ml-auto h-3 w-16" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
