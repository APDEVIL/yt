"use client";

import { ChannelHeader } from "@/components/channel/channel-header";
import { VideoGrid } from "@/components/video/video-grid";
import { PlaylistCard } from "@/components/playlist/playlist-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useInfiniteChannelVideos } from "@/hooks/use-infinite-videos";
import { api } from "@/trpc/react";
import type { UserProfile } from "@/server/db/schema";

interface Props {
  profile: UserProfile & { isSubscribed: boolean };
  isOwner: boolean;
}

export function ChannelPageClient({ profile, isOwner }: Props) {
  const {
    videos: longVideos,
    isLoading: longLoading,
    fetchNextPage: fetchLong,
    hasNextPage: hasMoreLong,
    isFetchingNextPage: fetchingLong,
  } = useInfiniteChannelVideos(profile.userId, "long");

  const {
    videos: shorts,
    isLoading: shortsLoading,
    fetchNextPage: fetchShorts,
    hasNextPage: hasMoreShorts,
    isFetchingNextPage: fetchingShorts,
  } = useInfiniteChannelVideos(profile.userId, "short");

  const { data: playlists, isLoading: playlistsLoading } =
    api.playlist.byChannel.useQuery({ userId: profile.userId });

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6 space-y-6">
      {/* Channel header */}
      <ChannelHeader profile={profile} isOwner={isOwner} />

      {/* Tabs */}
      <Tabs defaultValue="videos" className="space-y-6">
        <TabsList className="h-auto rounded-none border-b bg-transparent p-0 w-full justify-start gap-0">
          {["videos", "shorts", "playlists", "about"].map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-5 pb-2 pt-2 font-medium capitalize text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Videos tab */}
        <TabsContent value="videos" className="mt-0">
          <VideoGrid
            videos={longVideos}
            isLoading={longLoading}
            hasNextPage={hasMoreLong}
            isFetchingNextPage={fetchingLong}
            fetchNextPage={fetchLong}
          />
        </TabsContent>

        {/* Shorts tab */}
        <TabsContent value="shorts" className="mt-0">
          <VideoGrid
            videos={shorts}
            isLoading={shortsLoading}
            hasNextPage={hasMoreShorts}
            isFetchingNextPage={fetchingShorts}
            fetchNextPage={fetchShorts}
          />
        </TabsContent>

        {/* Playlists tab */}
        <TabsContent value="playlists" className="mt-0">
          {playlistsLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2.5">
                  <div className="aspect-video w-full animate-pulse rounded-xl bg-muted" />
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
            <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
              <p className="font-medium text-muted-foreground">
                No playlists yet
              </p>
            </div>
          )}
        </TabsContent>

        {/* About tab */}
        <TabsContent value="about" className="mt-0">
          <div className="max-w-2xl space-y-6">
            {profile.bio ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Description
                </h3>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {profile.bio}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                This channel hasn't added a description yet.
              </p>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Stats
              </h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Joined",
                    value: new Date(profile.createdAt).toLocaleDateString(
                      "en-US",
                      { month: "long", year: "numeric" },
                    ),
                  },
                  {
                    label: "Total views",
                    value: profile.totalViews.toLocaleString(),
                  },
                  {
                    label: "Subscribers",
                    value: profile.subscriberCount.toLocaleString(),
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border bg-muted/30 p-4 space-y-1"
                  >
                    <p className="text-xs text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="text-sm font-semibold">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}