"use client";

import { VideoCard } from "@/components/video/video-card";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatCount, timeAgo } from "@/server/lib/utils";
import type { Session } from "@/server/better-auth/client";
import {
  ListVideo,
  Lock,
  Play,
  Shuffle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Props {
  playlist: {
    id: string;
    title: string;
    description: string | null;
    isPublic: boolean;
    videoCount: number;
    thumbnailUrl: string | null;
    userId: string;
    createdAt: Date;
    updatedAt: Date;
    items: {
      video: {
        id: string;
        title: string;
        thumbnailUrl: string | null;
        duration: number | null;
        viewCount: number;
        likeCount: number;
        commentCount: number;
        publishedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        categoryId: string | null;
        userId: string;
        type: "long" | "short";
        status: string;
        description: string | null;
        tags: string[] | null;
        videoUrl: string;
      };
    }[];
    owner: {
      handle: string;
      displayName: string | null;
      avatarUrl: string | null;
    } | null;
  };
  session: Session | null;
}

export function PlaylistPageClient({ playlist, session }: Props) {
  const router = useRouter();
  const firstVideo = playlist.items[0]?.video;

  const handlePlayAll = () => {
    if (firstVideo) router.push(`/watch/${firstVideo.id}`);
  };

  const handleShuffle = () => {
    const rand =
      playlist.items[Math.floor(Math.random() * playlist.items.length)]?.video;
    if (rand) router.push(`/watch/${rand.id}`);
  };

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[340px_1fr]">
        {/* Left — playlist info panel */}
        <div className="lg:sticky lg:top-24 space-y-5 self-start">
          {/* Thumbnail */}
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-muted">
            {playlist.thumbnailUrl ? (
              <Image
                src={playlist.thumbnailUrl}
                alt={playlist.title}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <ListVideo className="h-12 w-12 text-muted-foreground/40" />
                <span className="text-xs text-muted-foreground">
                  No thumbnail
                </span>
              </div>
            )}
            {/* Stacked effect */}
            <div className="absolute inset-x-0 bottom-0 h-1.5 bg-background/60 backdrop-blur-sm" />
            <div className="absolute inset-x-1 bottom-1.5 h-1.5 rounded-b-xl bg-background/40 backdrop-blur-sm" />
          </div>

          {/* Info */}
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <h1 className="flex-1 text-xl font-bold leading-snug">
                {playlist.title}
              </h1>
              {!playlist.isPublic && (
                <Badge variant="outline" className="shrink-0 gap-1 text-xs mt-0.5">
                  <Lock className="h-3 w-3" />
                  Private
                </Badge>
              )}
            </div>

            {/* Owner */}
            {playlist.owner && (
              <Link
                href={`/channel/${playlist.owner.handle}`}
                className="flex items-center gap-2 w-fit hover:text-primary transition-colors"
              >
                <UserAvatar
                  src={playlist.owner.avatarUrl}
                  name={playlist.owner.displayName}
                  size="xs"
                />
                <span className="text-sm font-medium">
                  {playlist.owner.displayName ?? playlist.owner.handle}
                </span>
              </Link>
            )}

            <p className="text-xs text-muted-foreground">
              {formatCount(playlist.videoCount)} video
              {playlist.videoCount !== 1 ? "s" : ""} · Updated{" "}
              {timeAgo(playlist.updatedAt)}
            </p>

            {playlist.description && (
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                {playlist.description}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              className="flex-1 gap-2"
              onClick={handlePlayAll}
              disabled={!firstVideo}
            >
              <Play className="h-4 w-4 fill-current" />
              Play all
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleShuffle}
              disabled={playlist.items.length < 2}
              aria-label="Shuffle playlist"
            >
              <Shuffle className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Right — video list */}
        <div className="space-y-1">
          <div className="flex items-center justify-between pb-3">
            <p className="text-sm font-semibold text-muted-foreground">
              {playlist.videoCount} video{playlist.videoCount !== 1 ? "s" : ""}
            </p>
          </div>

          {playlist.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
              <ListVideo className="h-10 w-10 text-muted-foreground/40" />
              <p className="font-medium">This playlist is empty</p>
              <p className="text-sm text-muted-foreground">
                Add videos to get started
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {playlist.items.map(({ video }, index) => (
                <div
                  key={video.id}
                  className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted/60 transition-colors group"
                >
                  {/* Index */}
                  <span className="w-6 shrink-0 text-center text-sm tabular-nums text-muted-foreground group-hover:hidden">
                    {index + 1}
                  </span>
                  <Play className="h-4 w-4 shrink-0 text-muted-foreground hidden group-hover:block" />

                  {/* Video card in list mode */}
                  <div className="flex-1 min-w-0">
                    <VideoCard 
                      video={{ ...video, status: video.status as any }} 
                      layout="list" 
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}