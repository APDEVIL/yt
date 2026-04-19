"use client";

import { VideoGrid } from "@/components/video/video-grid";
import { UserAvatar } from "@/components/ui/avatar";
import { useInfiniteSubscriptionFeed } from "@/hooks/use-infinite-videos";
import { api } from "@/trpc/react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import Link from "next/link";

export function SubscriptionFeedClient() {
  const {
    videos,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteSubscriptionFeed();

  const { data: subscriptions } = api.subscription.mine.useQuery({ limit: 50 });

  return (
    <div className="space-y-6 py-6 px-4 max-w-screen-xl mx-auto">
      <h1 className="text-xl font-bold">Subscriptions</h1>

      {/* Subscribed channels strip */}
      {subscriptions && subscriptions.length > 0 && (
        <ScrollArea className="w-full">
          <div className="flex gap-4 pb-2">
            {subscriptions.map(({ channel }) => (
              <Link
                key={channel.userId}
                href={`/channel/${channel.handle}`}
                className="flex flex-col items-center gap-1.5 min-w-[64px] group"
              >
                <div className="ring-2 ring-transparent group-hover:ring-primary transition-all rounded-full">
                  <UserAvatar
                    src={channel.avatarUrl}
                    name={channel.displayName}
                    size="lg"
                  />
                </div>
                <span className="text-[11px] text-muted-foreground group-hover:text-foreground transition-colors truncate max-w-[64px] text-center">
                  {channel.displayName ?? channel.handle}
                </span>
              </Link>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      )}

      <VideoGrid
        videos={videos}
        isLoading={isLoading}
        isFetchingNextPage={isFetchingNextPage}
        hasNextPage={hasNextPage}
        fetchNextPage={fetchNextPage}
      />
    </div>
  );
}