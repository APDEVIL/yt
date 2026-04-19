"use client";

import { ShortPlayer } from "./short-player";
import { useInfiniteShortsFeed } from "@/hooks/use-infinite-videos";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ShortsFeed() {
  const {
    shorts,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteShortsFeed();

  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // IntersectionObserver — whichever short is > 60% visible becomes active
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = itemRefs.current.findIndex(
              (el) => el === entry.target,
            );
            if (idx !== -1) setActiveIndex(idx);
          }
        });
      },
      { threshold: 0.6 },
    );

    itemRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [shorts.length]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!shorts.length) {
    return (
      <div className="flex h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-2">
        <p className="text-lg font-medium">No shorts yet</p>
        <p className="text-sm text-muted-foreground">Check back later</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-[calc(100vh-3.5rem)] overflow-y-scroll snap-y snap-mandatory scroll-smooth overscroll-contain"
      style={{ scrollbarWidth: "none" }}
    >
      {shorts.map((short, i) => (
        <div
          key={short.id}
          ref={(el) => { itemRefs.current[i] = el; }}
          className="h-[calc(100vh-3.5rem)] w-full snap-start snap-always flex items-center justify-center px-4 py-4"
        >
          <ShortPlayer
            short={{
              ...short,
              channel: short.channel ?? null,
            }}
            isActive={activeIndex === i}
          />
        </div>
      ))}

      {/* Load more trigger at the bottom */}
      <div className="h-1">
        <InfiniteScrollSentinel
          onLoadMore={fetchNextPage}
          hasMore={!!hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
        />
      </div>
    </div>
  );
}