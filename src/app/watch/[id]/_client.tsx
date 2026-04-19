"use client";

import { VideoPlayer } from "@/components/video/video-player";
import { VideoActions } from "@/components/video/video-action";
import { VideoDescription } from "@/components/video/video-description";
import { VideoCard } from "@/components/video/video-card";
import { CommentSection } from "@/components/comment/comment-section";
import { SubscribeButton } from "@/components/channel/subscribe-button";
import { UserAvatar } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc/react";
import { formatCount, timeAgo } from "@/server/lib/utils";
import type { Video } from "@/server/db/schema";
import type { Session } from "@/server/better-auth/client";
import Link from "next/link";

interface Props {
  video: Video & {
    isLiked: boolean;
    channel: {
      handle: string;
      displayName: string | null;
      avatarUrl: string | null;
      subscriberCount: number;
      userId: string;
    } | null;
  };
  session: Session | null;
}

export function WatchPageClient({ video, session }: Props) {
  const saveProgress = api.video.saveProgress.useMutation();

  const { data: recommended } = api.video.byChannel.useQuery(
    { userId: video.userId, limit: 10, type: "long" },
    { enabled: !!video.userId },
  );

  const { data: subStatus } = api.subscription.status.useQuery(
    { channelId: video.userId },
    { enabled: !!session && !!video.channel },
  );

  const handleProgress = (watchedSeconds: number, duration: number) => {
    if (!session) return;
    saveProgress.mutate({ videoId: video.id, watchedSeconds, duration });
  };

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        {/* Left — player + details */}
        <div className="min-w-0 space-y-4">
          {/* Player */}
          <VideoPlayer
            src={video.videoUrl}
            poster={video.thumbnailUrl ?? undefined}
            onProgress={handleProgress}
            className="w-full"
          />

          {/* Title */}
          <h1 className="text-lg font-bold leading-snug sm:text-xl">
            {video.title}
          </h1>

          {/* Channel row + actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {video.channel && (
                <Link href={`/channel/${video.channel.handle}`}>
                  <UserAvatar
                    src={video.channel.avatarUrl}
                    name={video.channel.displayName}
                    size="md"
                  />
                </Link>
              )}
              <div className="min-w-0">
                {video.channel && (
                  <Link
                    href={`/channel/${video.channel.handle}`}
                    className="block truncate text-sm font-semibold hover:text-primary transition-colors"
                  >
                    {video.channel.displayName ?? video.channel.handle}
                  </Link>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatCount(video.channel?.subscriberCount ?? 0)} subscribers
                </p>
              </div>
              {video.channel && (
                <SubscribeButton
                  channelId={video.channel.userId}
                  initialSubscribed={subStatus?.subscribed ?? false}
                  initialCount={video.channel.subscriberCount}
                />
              )}
            </div>

            <VideoActions
              videoId={video.id}
              initialLikeCount={video.likeCount}
              initialIsLiked={video.isLiked}
            />
          </div>

          {/* Meta */}
          <p className="text-xs text-muted-foreground">
            {formatCount(video.viewCount)} views · {timeAgo(video.publishedAt ?? video.createdAt)}
          </p>

          {/* Description + tags */}
          <VideoDescription
            description={video.description}
            tags={video.tags}
          />

          <Separator />

          {/* Comments */}
          <CommentSection
            videoId={video.id}
            commentCount={video.commentCount}
          />
        </div>

        {/* Right — recommended */}
        <aside className="space-y-3">
          <p className="text-sm font-semibold text-muted-foreground">
            More from this channel
          </p>
          {recommended?.items
            .filter((v) => v.id !== video.id)
            .map((v) => (
              <VideoCard key={v.id} video={v} layout="list" />
            ))}
        </aside>
      </div>
    </div>
  );
}