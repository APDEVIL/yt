"use client";

import { useIntersectionObserver } from "@/hooks/use-infinite-videos";
import { Loader2 } from "lucide-react";

interface Props {
  onLoadMore: () => void;
  hasMore: boolean;
  isFetchingNextPage: boolean;
}

export function InfiniteScrollSentinel({
  onLoadMore,
  hasMore,
  isFetchingNextPage,
}: Props) {
  const ref = useIntersectionObserver(() => {
    if (hasMore && !isFetchingNextPage) onLoadMore();
  });

  if (!hasMore) return null;

  return (
    <div ref={ref} className="flex justify-center py-8">
      {isFetchingNextPage && (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}