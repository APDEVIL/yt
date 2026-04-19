"use client";

import { VideoCard } from "@/components/video/video-card";
import { VideoCardSkeleton } from "@/components/video/video-card-skeleton";
import { PlaylistCard } from "@/components/playlist/playlist-card";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll";
import { api } from "@/trpc/react";
import { useRequireAuth } from "@/hooks/use-session";
import { useSearchParams, useRouter } from "next/navigation";
import { History, ListVideo, Loader2, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";

type LibraryTab = "history" | "playlists" | "liked";

const TABS: { value: LibraryTab; label: string; icon: React.ElementType }[] = [
  { value: "history", label: "History", icon: History },
  { value: "playlists", label: "Playlists", icon: ListVideo },
  { value: "liked", label: "Liked videos", icon: ThumbsUp },
];

export default function LibraryPage() {
  const { session, isPending } = useRequireAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = (searchParams.get("tab") as LibraryTab) ?? "history";

  const setTab = (t: LibraryTab) => {
    router.push(`/library?tab=${t}`);
  };

  // ── History ────────────────────────────────────────────────────────────────
  const {
    data: historyData,
    isLoading: historyLoading,
    fetchNextPage: fetchHistory,
    hasNextPage: hasMoreHistory,
    isFetchingNextPage: fetchingHistory,
  } = api.video.history.useInfiniteQuery(
    { limit: 20 },
    {
      getNextPageParam: (last) => last.nextCursor,
      enabled: !!session && tab === "history",
    },
  );
  const historyItems = historyData?.pages.flatMap((p) => p.items) ?? [];

  // ── Liked ──────────────────────────────────────────────────────────────────
  const {
    data: likedData,
    isLoading: likedLoading,
    fetchNextPage: fetchLiked,
    hasNextPage: hasMoreLiked,
    isFetchingNextPage: fetchingLiked,
  } = api.video.liked.useInfiniteQuery(
    { limit: 20 },
    {
      getNextPageParam: (last) => last.nextCursor,
      enabled: !!session && tab === "liked",
    },
  );
  const likedItems = likedData?.pages.flatMap((p) => p.items) ?? [];

  // ── Playlists ──────────────────────────────────────────────────────────────
  const { data: playlists, isLoading: playlistsLoading } =
    api.playlist.mine.useQuery(undefined, {
      enabled: !!session && tab === "playlists",
    });

  if (isPending) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6 space-y-6">
      <h1 className="text-xl font-bold">Library</h1>

      {/* Tab bar */}
      <div className="flex gap-1 border-b">
        {TABS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={cn(
              "flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              tab === value
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/40",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* History tab */}
      {tab === "history" && (
        <>
          {historyLoading ? (
            <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <VideoCardSkeleton key={i} />
              ))}
            </div>
          ) : historyItems.length === 0 ? (
            <EmptyState
              icon={<History className="h-10 w-10 text-muted-foreground/40" />}
              title="No watch history"
              description="Videos you watch will appear here"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {historyItems.map(({ video }) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
              <InfiniteScrollSentinel
                onLoadMore={fetchHistory}
                hasMore={!!hasMoreHistory}
                isFetchingNextPage={fetchingHistory}
              />
            </>
          )}
        </>
      )}

      {/* Playlists tab */}
      {tab === "playlists" && (
        <>
          {playlistsLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2.5">
                  <div className="aspect-video animate-pulse rounded-xl bg-muted" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : playlists && playlists.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {playlists.map((pl) => (
                <PlaylistCard key={pl.id} playlist={pl} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<ListVideo className="h-10 w-10 text-muted-foreground/40" />}
              title="No playlists yet"
              description="Create playlists to organize videos you love"
            />
          )}
        </>
      )}

      {/* Liked tab */}
      {tab === "liked" && (
        <>
          {likedLoading ? (
            <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <VideoCardSkeleton key={i} />
              ))}
            </div>
          ) : likedItems.length === 0 ? (
            <EmptyState
              icon={<ThumbsUp className="h-10 w-10 text-muted-foreground/40" />}
              title="No liked videos"
              description="Videos you like will appear here"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {likedItems.map(({ video }) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
              <InfiniteScrollSentinel
                onLoadMore={fetchLiked}
                hasMore={!!hasMoreLiked}
                isFetchingNextPage={fetchingLiked}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      {icon}
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}