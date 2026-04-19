"use client";

import { VideoGrid } from "@/components/video/video-grid";
import { VideoCard } from "@/components/video/video-card";
import { useInfiniteHomeFeed } from "@/hooks/use-infinite-videos";
import { api } from "@/trpc/react";
import { cn } from "@/lib/utils";
import { Flame } from "lucide-react";
import { useState } from "react";

const CATEGORIES = [
  { id: undefined, label: "All" },
  { id: "music", label: "Music" },
  { id: "gaming", label: "Gaming" },
  { id: "tech", label: "Technology" },
  { id: "sports", label: "Sports" },
  { id: "cooking", label: "Cooking" },
  { id: "travel", label: "Travel" },
  { id: "education", label: "Education" },
  { id: "comedy", label: "Comedy" },
  { id: "news", label: "News" },
];

export function HomeFeedClient() {
  const [activeCategory, setActiveCategory] = useState<string | undefined>(
    undefined,
  );

  const {
    videos,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteHomeFeed({ categoryId: activeCategory });

  const { data: trendingData } = api.video.trending.useQuery(
    { limit: 6, type: "long" },
    { staleTime: 5 * 60 * 1000 },
  );

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6 space-y-8">
      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.label}
            onClick={() => setActiveCategory(cat.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all",
              activeCategory === cat.id
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground",
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Trending strip — only on All tab */}
      {!activeCategory &&
        trendingData &&
        trendingData.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              <h2 className="text-base font-semibold">Trending now</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {trendingData.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          </section>
        )}

      {/* Main feed */}
      <section className="space-y-4">
        {!activeCategory && trendingData && trendingData.length > 0 && (
          <h2 className="text-base font-semibold">Latest videos</h2>
        )}
        <VideoGrid
          videos={videos}
          isLoading={isLoading}
          isFetchingNextPage={isFetchingNextPage}
          hasNextPage={hasNextPage}
          fetchNextPage={fetchNextPage}
        />
      </section>
    </div>
  );
}