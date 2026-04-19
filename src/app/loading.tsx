import { VideoGridSkeleton } from "@/components/video/video-card-skeleton";

export default function HomeLoading() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6">
      {/* Category chips skeleton */}
      <div className="mb-6 flex gap-2 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-8 w-20 shrink-0 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <VideoGridSkeleton count={12} />
      </div>
    </div>
  );
}