"use client";

import { VideoCard } from "@/components/video/video-card";
import { VideoCardSkeleton } from "@/components/video/video-card-skeleton";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc/react";
import { formatCount } from "@/server/lib/utils";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { Filter, Search, Users, Video } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

type ResultType = "all" | "video" | "short" | "channel";
type SortMode = "relevance" | "newest" | "views";

export default function SearchPage() {
  const searchParams = useSearchParams();
  const rawQuery = searchParams.get("q") ?? "";
  const [type, setType] = useState<ResultType>("all");
  const [sort, setSort] = useState<SortMode>("relevance");

  const query = useDebounce(rawQuery, 200);

  const { data, isLoading } = api.search.all.useQuery(
    { query, type, sort, limit: 30 },
    { enabled: query.length >= 1 },
  );

  const totalResults =
    (data?.videos?.length ?? 0) + (data?.channels?.length ?? 0);

  const typeFilters: { value: ResultType; label: string; icon: React.ElementType }[] = [
    { value: "all", label: "All", icon: Search },
    { value: "video", label: "Videos", icon: Video },
    { value: "short", label: "Shorts", icon: Video },
    { value: "channel", label: "Channels", icon: Users },
  ];

  const sortFilters: { value: SortMode; label: string }[] = [
    { value: "relevance", label: "Relevance" },
    { value: "newest", label: "Newest" },
    { value: "views", label: "Most viewed" },
  ];

  return (
    <div className="mx-auto max-w-screen-lg px-4 py-6 space-y-6">
      {/* Query header */}
      {rawQuery && (
        <div>
          <h1 className="text-lg font-bold">
            Results for{" "}
            <span className="text-primary">"{rawQuery}"</span>
          </h1>
          {!isLoading && (
            <p className="text-sm text-muted-foreground mt-0.5">
              {totalResults > 0
                ? `About ${formatCount(totalResults)} results`
                : "No results found"}
            </p>
          )}
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Type filters */}
        <div className="flex items-center gap-1 rounded-full border p-1">
          {typeFilters.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.value}
                onClick={() => setType(f.value)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                  type === f.value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="h-5 w-px bg-border hidden sm:block" />

        {/* Sort filters */}
        <div className="flex items-center gap-1">
          <Filter className="h-3.5 w-3.5 text-muted-foreground ml-1" />
          {sortFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => setSort(f.value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                sort === f.value
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {!rawQuery && (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
          <Search className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-lg font-medium">Search for videos and channels</p>
          <p className="text-sm text-muted-foreground">
            Use the search bar above to find content
          </p>
        </div>
      )}

      {/* Loading */}
      {isLoading && rawQuery && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <VideoCardSkeleton key={i} />
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {data && !isLoading && (
        <div className="space-y-8">
          {/* Channel results */}
          {data.channels && data.channels.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Channels
                </h2>
              </div>
              <div className="space-y-3">
                {data.channels.map((channel) => (
                  <Link
                    key={channel.userId}
                    href={`/channel/${channel.handle}`}
                    className="flex items-center gap-4 rounded-xl p-3 hover:bg-muted transition-colors"
                  >
                    <UserAvatar
                      src={channel.avatarUrl}
                      name={channel.displayName}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold truncate">
                        {channel.displayName ?? channel.handle}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        @{channel.handle}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatCount(channel.subscriberCount)} subscribers
                      </p>
                      {channel.bio && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {channel.bio}
                        </p>
                      )}
                    </div>
                    <Button variant="outline" size="sm" className="shrink-0 rounded-full">
                      View channel
                    </Button>
                  </Link>
                ))}
              </div>
              {data.videos && data.videos.length > 0 && <Separator />}
            </div>
          )}

          {/* Video results */}
          {data.videos && data.videos.length > 0 && (
            <div className="space-y-4">
              {type === "all" && data.channels && data.channels.length > 0 && (
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Videos
                  </h2>
                </div>
              )}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {data.videos.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </div>
          )}

          {/* No results */}
          {totalResults === 0 && rawQuery && (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
              <Search className="h-10 w-10 text-muted-foreground/30" />
              <p className="font-medium">
                No results for "{rawQuery}"
              </p>
              <p className="text-sm text-muted-foreground">
                Try different keywords or remove filters
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}