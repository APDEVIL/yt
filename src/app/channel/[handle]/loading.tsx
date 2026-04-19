import { Skeleton } from "@/components/ui/skeleton";
import { VideoGridSkeleton } from "@/components/video/video-card-skeleton";

export default function ChannelLoading() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6 space-y-6">
      {/* Banner */}
      <Skeleton className="h-32 sm:h-44 w-full rounded-xl" />

      {/* Channel info row */}
      <div className="flex items-start gap-5">
        <Skeleton className="h-20 w-20 -mt-10 ml-4 rounded-full ring-4 ring-background shrink-0" />
        <div className="flex-1 space-y-2 pt-2">
          <Skeleton className="h-6 w-48 rounded" />
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-4 w-40 rounded" />
        </div>
        <Skeleton className="h-9 w-28 rounded-full shrink-0" />
      </div>

      {/* Tabs skeleton */}
      <div className="flex gap-1 border-b pb-0">
        {["Videos", "Shorts", "Playlists", "About"].map((t) => (
          <Skeleton key={t} className="h-9 w-20 rounded-t-md" />
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <VideoGridSkeleton count={8} />
      </div>
    </div>
  );
}