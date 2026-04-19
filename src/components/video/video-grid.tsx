"use client";

import { VideoCard } from "./video-card";
import { VideoGridSkeleton } from "./video-card-skeleton";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll";
import type { Video } from "@/server/db/schema";
import { cn } from "@/lib/utils";

interface Props {
  videos: (Video & {
    channel?: {
      handle: string;
      displayName: string | null;
      avatarUrl: string | null;
    } | null;
  })[];
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  fetchNextPage?: () => void;
  className?: string;
}

const gridClass =
  "grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export function VideoGrid({
  videos,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  fetchNextPage,
  className,
}: Props) {
  if (isLoading) {
    return (
      <div className={cn(gridClass, className)}>
        <VideoGridSkeleton count={12} />
      </div>
    );
  }

  if (!videos.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-lg font-medium text-muted-foreground">No videos found</p>
        <p className="mt-1 text-sm text-muted-foreground">Check back later</p>
      </div>
    );
  }

  return (
    <>
      <div className={cn(gridClass, className)}>
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
        {isFetchingNextPage && <VideoGridSkeleton count={4} />}
      </div>
      {fetchNextPage && (
        <InfiniteScrollSentinel
          onLoadMore={fetchNextPage}
          hasMore={!!hasNextPage}
          isFetchingNextPage={!!isFetchingNextPage}
        />
      )}
    </>
  );
}