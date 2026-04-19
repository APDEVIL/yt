"use client";

import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TimeAgo } from "@/components/ui/time-ago";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { formatCount } from "@/server/lib/utils";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pin,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Author {
  handle: string;
  displayName: string | null;
  avatarUrl: string | null;
}

interface CommentData {
  id: string;
  userId: string;
  body: string;
  likeCount: number;
  replyCount: number;
  isPinned: boolean;
  createdAt: Date;
  videoId: string;
  parentId: string | null;
  author: Author | null | undefined;
  isLiked: boolean;
}

interface Props {
  comment: CommentData;
  videoId: string;
  videoOwnerId?: string;
  depth?: number;
}

export function CommentItem({
  comment,
  videoId,
  videoOwnerId,
  depth = 0,
}: Props) {
  const { session } = useSession();
  const utils = api.useUtils();

  const [likeCount, setLikeCount] = useState(comment.likeCount);
  const [isLiked, setIsLiked] = useState(comment.isLiked);
  const [showReplies, setShowReplies] = useState(false);
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyBody, setReplyBody] = useState("");

  const isOwn = session?.user.id === comment.userId;
  const isVideoOwner = session?.user.id === videoOwnerId;

  // ── Like ──────────────────────────────────────────────────────────────────
  const toggleLike = api.comment.toggleLike.useMutation({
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

  // ── Delete ────────────────────────────────────────────────────────────────
  const deleteComment = api.comment.delete.useMutation({
    onSuccess: () => {
      toast.success("Comment deleted");
      void utils.comment.list.invalidate({ videoId });
    },
    onError: () => toast.error("Failed to delete comment"),
  });

  // ── Pin ───────────────────────────────────────────────────────────────────
  const togglePin = api.comment.togglePin.useMutation({
    onSuccess: () => {
      toast.success(comment.isPinned ? "Comment unpinned" : "Comment pinned");
      void utils.comment.list.invalidate({ videoId });
    },
    onError: () => toast.error("Failed to pin comment"),
  });

  // ── Reply submit ──────────────────────────────────────────────────────────
  const addReply = api.comment.add.useMutation({
    onSuccess: () => {
      setReplyBody("");
      setShowReplyInput(false);
      setShowReplies(true);
      void utils.comment.replies.invalidate({ parentId: comment.id });
      toast.success("Reply posted");
    },
    onError: () => toast.error("Failed to post reply"),
  });

  // ── Replies query (lazy) ──────────────────────────────────────────────────
  const { data: repliesData, isLoading: repliesLoading } =
    api.comment.replies.useQuery(
      { parentId: comment.id, limit: 10 },
      { enabled: showReplies && comment.replyCount > 0 },
    );

  return (
    <div className={cn("flex gap-3", depth > 0 && "ml-10 mt-3")}>
      {/* Avatar */}
      <Link
        href={`/channel/${comment.author?.handle ?? ""}`}
        className="shrink-0 mt-0.5"
      >
        <UserAvatar
          src={comment.author?.avatarUrl}
          name={comment.author?.displayName}
          size={depth > 0 ? "xs" : "sm"}
        />
      </Link>

      <div className="flex-1 min-w-0">
        {/* Pinned badge */}
        {comment.isPinned && (
          <div className="flex items-center gap-1 mb-1.5 text-xs text-muted-foreground">
            <Pin className="h-3 w-3" />
            Pinned comment
          </div>
        )}

        {/* Author + time */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/channel/${comment.author?.handle ?? ""}`}
            className="text-sm font-semibold hover:text-primary transition-colors"
          >
            {comment.author?.displayName ?? comment.author?.handle ?? "User"}
          </Link>
          <TimeAgo
            date={comment.createdAt}
            className="text-xs text-muted-foreground"
          />
        </div>

        {/* Body */}
        <p className="mt-1 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
          {comment.body}
        </p>

        {/* Actions row */}
        <div className="mt-2 flex items-center gap-1 flex-wrap">
          {/* Like */}
          <button
            onClick={() => {
              if (!session) {
                toast.info("Sign in to like comments");
                return;
              }
              toggleLike.mutate({ commentId: comment.id });
            }}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
              "hover:bg-muted",
              isLiked
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
            disabled={toggleLike.isPending}
          >
            <ThumbsUp
              className={cn("h-3.5 w-3.5", isLiked && "fill-current")}
            />
            {likeCount > 0 && (
              <span className="tabular-nums">{formatCount(likeCount)}</span>
            )}
          </button>

          {/* Reply — only on top-level comments */}
          {depth === 0 && (
            <button
              onClick={() => {
                if (!session) {
                  toast.info("Sign in to reply");
                  return;
                }
                setShowReplyInput((p) => !p);
              }}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Reply
            </button>
          )}

          {/* More options */}
          {(isOwn || isVideoOwner) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {isVideoOwner && depth === 0 && (
                  <DropdownMenuItem
                    onClick={() =>
                      togglePin.mutate({
                        commentId: comment.id,
                        videoId,
                      })
                    }
                    className="gap-2 text-xs"
                  >
                    <Pin className="h-3.5 w-3.5" />
                    {comment.isPinned ? "Unpin comment" : "Pin comment"}
                  </DropdownMenuItem>
                )}
                {isOwn && (
                  <DropdownMenuItem
                    onClick={() =>
                      deleteComment.mutate({ id: comment.id })
                    }
                    className="gap-2 text-xs text-destructive focus:text-destructive"
                    disabled={deleteComment.isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Reply input */}
        {showReplyInput && (
          <div className="mt-3 flex gap-2">
            <UserAvatar
              src={session?.user.image}
              name={session?.user.name}
              size="xs"
              className="shrink-0 mt-1"
            />
            <div className="flex-1 space-y-2">
              <Textarea
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Add a reply..."
                rows={2}
                className="resize-none text-sm min-h-0"
                autoFocus
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowReplyInput(false);
                    setReplyBody("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!replyBody.trim() || addReply.isPending}
                  onClick={() =>
                    addReply.mutate({
                      videoId,
                      body: replyBody.trim(),
                      parentId: comment.id,
                    })
                  }
                >
                  {addReply.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    "Reply"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Show/hide replies toggle */}
        {depth === 0 && comment.replyCount > 0 && (
          <button
            onClick={() => setShowReplies((p) => !p)}
            className="mt-2 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
          >
            {showReplies ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            {showReplies
              ? "Hide replies"
              : `${comment.replyCount} repl${comment.replyCount === 1 ? "y" : "ies"}`}
          </button>
        )}

        {/* Replies list */}
        {showReplies && (
          <div className="mt-1">
            {repliesLoading ? (
              <div className="ml-10 mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading replies...
              </div>
            ) : (
              repliesData?.items.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={{
                    ...reply,
                    isLiked: false,
                  }}
                  videoId={videoId}
                  videoOwnerId={videoOwnerId}
                  depth={1}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}