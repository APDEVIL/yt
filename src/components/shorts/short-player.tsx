"use client";

import { usePlayer } from "@/hooks/use-player";
import { formatCount, formatDuration } from "@/server/lib/utils";
import { UserAvatar } from "@/components/ui/avatar";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import type { Video } from "@/server/db/schema";
import {
  MessageCircle,
  Pause,
  Play,
  Share2,
  ThumbsUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface ShortWithChannel extends Video {
  isLiked: boolean;
  channel: {
    handle: string;
    displayName: string | null;
    avatarUrl: string | null;
  } | null;
}

interface Props {
  short: ShortWithChannel;
  isActive: boolean;
}

export function ShortPlayer({ short, isActive }: Props) {
  const { session } = useSession();
  const { videoRef, state, actions } = usePlayer(0);
  const [likeCount, setLikeCount] = useState(short.likeCount);
  const [isLiked, setIsLiked] = useState(short.isLiked);
  const [showPauseIcon, setShowPauseIcon] = useState(false);
  const pauseTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Play/pause based on whether this short is the active (visible) one
  useEffect(() => {
    if (isActive) {
      void videoRef.current?.play();
    } else {
      videoRef.current?.pause();
    }
  }, [isActive, videoRef]);

  const toggleLike = api.shorts.toggleLike.useMutation({
    onMutate: () => {
      setIsLiked((p) => !p);
      setLikeCount((p) => (isLiked ? p - 1 : p + 1));
    },
    onError: () => {
      setIsLiked((p) => !p);
      setLikeCount((p) => (isLiked ? p + 1 : p - 1));
      toast.error("Failed to update like");
    },
  });

  const handleTap = () => {
    actions.togglePlay();
    setShowPauseIcon(true);
    clearTimeout(pauseTimer.current);
    pauseTimer.current = setTimeout(() => setShowPauseIcon(false), 700);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/watch/${short.id}`;
    if (navigator.share) {
      await navigator.share({ url, title: short.title });
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const progressPercent = state.duration
    ? (state.currentTime / state.duration) * 100
    : 0;

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {/* Video container — tall aspect ratio */}
      <div className="relative h-full max-h-[calc(100vh-3.5rem)] w-full max-w-sm overflow-hidden rounded-2xl bg-black">
        <video
          ref={videoRef}
          src={short.videoUrl}
          poster={short.thumbnailUrl ?? undefined}
          loop
          playsInline
          muted={state.muted}
          className="h-full w-full object-cover"
          onClick={handleTap}
        />

        {/* Play/pause tap feedback */}
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-150",
            showPauseIcon ? "opacity-100" : "opacity-0",
          )}
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50">
            {state.playing ? (
              <Play className="h-8 w-8 fill-white text-white" />
            ) : (
              <Pause className="h-8 w-8 fill-white text-white" />
            )}
          </div>
        </div>

        {/* Bottom overlay — title + channel */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 pb-5 pt-16">
          {/* Channel info */}
          {short.channel && (
            <Link
              href={`/channel/${short.channel.handle}`}
              className="flex items-center gap-2 mb-2 w-fit"
            >
              <UserAvatar
                src={short.channel.avatarUrl}
                name={short.channel.displayName}
                size="sm"
              />
              <span className="text-sm font-semibold text-white">
                @{short.channel.handle}
              </span>
            </Link>
          )}

          {/* Title */}
          <p className="text-sm text-white/90 line-clamp-2 leading-snug max-w-[75%]">
            {short.title}
          </p>

          {/* Duration */}
          {state.duration > 0 && (
            <p className="mt-1 text-xs text-white/60 tabular-nums">
              {formatDuration(state.currentTime)} / {formatDuration(state.duration)}
            </p>
          )}
        </div>

        {/* Progress bar — absolute bottom */}
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/20">
          <div
            className="h-full bg-white transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Right action sidebar */}
      <div className="absolute right-2 bottom-24 flex flex-col items-center gap-5 sm:right-[-64px]">
        {/* Like */}
        <ActionButton
          icon={
            <ThumbsUp
              className={cn(
                "h-6 w-6 transition-all",
                isLiked && "fill-current text-primary",
              )}
            />
          }
          label={formatCount(likeCount)}
          onClick={() => {
            if (!session) {
              toast.info("Sign in to like");
              return;
            }
            toggleLike.mutate({ videoId: short.id });
          }}
          active={isLiked}
        />

        {/* Comments */}
        <ActionButton
          icon={<MessageCircle className="h-6 w-6" />}
          label={formatCount(short.commentCount)}
          onClick={() => {
            toast.info("Comments coming soon");
          }}
        />

        {/* Share */}
        <ActionButton
          icon={<Share2 className="h-6 w-6" />}
          label="Share"
          onClick={() => void handleShare()}
        />

        {/* Mute */}
        <ActionButton
          icon={
            state.muted ? (
              <VolumeX className="h-6 w-6" />
            ) : (
              <Volume2 className="h-6 w-6" />
            )
          }
          label={state.muted ? "Unmute" : "Mute"}
          onClick={actions.toggleMute}
        />
      </div>
    </div>
  );
}

function ActionButton({
  icon,
  label,
  onClick,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 text-white transition-transform active:scale-90",
        active && "text-primary",
      )}
    >
      <div
        className={cn(
          "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm transition-colors hover:bg-white/20",
          active && "bg-primary/20 hover:bg-primary/30",
        )}
      >
        {icon}
      </div>
      <span className="text-[11px] font-medium leading-none">{label}</span>
    </button>
  );
}