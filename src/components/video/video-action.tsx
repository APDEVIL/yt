"use client";

import { Button } from "@/components/ui/button";
import { SaveToPlaylist } from "@/components/playlist/save-to-playlist";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { formatCount } from "@/server/lib/utils";
import { cn } from "@/lib/utils";
import { Share2, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Props {
  videoId: string;
  initialLikeCount: number;
  initialIsLiked: boolean;
}

export function VideoActions({ videoId, initialLikeCount, initialIsLiked }: Props) {
  const { session } = useSession();
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isLiked, setIsLiked] = useState(initialIsLiked);

  const toggleLike = api.video.toggleLike.useMutation({
    onMutate: () => {
      // Optimistic update
      setIsLiked((prev) => !prev);
      setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1));
    },
    onError: () => {
      // Revert
      setIsLiked((prev) => !prev);
      setLikeCount((prev) => (isLiked ? prev + 1 : prev - 1));
      toast.error("Failed to update like");
    },
  });

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ url, title: document.title });
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Like */}
      <Button
        variant={isLiked ? "default" : "outline"}
        size="sm"
        className={cn(
          "gap-2 rounded-full transition-all",
          isLiked && "bg-primary text-primary-foreground",
        )}
        onClick={() => {
          if (!session) {
            toast.info("Sign in to like videos");
            return;
          }
          toggleLike.mutate({ videoId });
        }}
        disabled={toggleLike.isPending}
      >
        <ThumbsUp
          className={cn("h-4 w-4", isLiked && "fill-current")}
        />
        <span className="tabular-nums">{formatCount(likeCount)}</span>
      </Button>

      {/* Share */}
      <Button
        variant="outline"
        size="sm"
        className="gap-2 rounded-full"
        onClick={() => void handleShare()}
      >
        <Share2 className="h-4 w-4" />
        Share
      </Button>

      {/* Save to playlist */}
      <SaveToPlaylist videoId={videoId} />
    </div>
  );
}