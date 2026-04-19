"use client";

import { CommentItem } from "./comment-item";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { formatCount } from "@/server/lib/utils";
import { ChevronDown, Loader2, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type SortMode = "top" | "newest";

interface Props {
  videoId: string;
  commentCount: number;
  videoOwnerId?: string;
}

export function CommentSection({ videoId, commentCount, videoOwnerId }: Props) {
  const { session } = useSession();
  const utils = api.useUtils();

  const [body, setBody] = useState("");
  const [focused, setFocused] = useState(false);
  const [sort, setSort] = useState<SortMode>("top");

  // ── Infinite comments ──────────────────────────────────────────────────────
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = api.comment.list.useInfiniteQuery(
    { videoId, limit: 20, sort },
    { getNextPageParam: (last) => last.nextCursor },
  );

  const comments = data?.pages.flatMap((p) => p.items) ?? [];

  // ── Post comment ───────────────────────────────────────────────────────────
  const addComment = api.comment.add.useMutation({
    onSuccess: () => {
      setBody("");
      setFocused(false);
      toast.success("Comment posted");
      void utils.comment.list.invalidate({ videoId });
    },
    onError: () => toast.error("Failed to post comment"),
  });

  const handlePost = () => {
    if (!body.trim()) return;
    addComment.mutate({ videoId, body: body.trim() });
  };

  const sortLabel: Record<SortMode, string> = {
    top: "Top comments",
    newest: "Newest first",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <h2 className="text-base font-semibold">
          {formatCount(commentCount)}{" "}
          {commentCount === 1 ? "Comment" : "Comments"}
        </h2>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs font-medium text-muted-foreground"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              {sortLabel[sort]}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem
              onClick={() => setSort("top")}
              className={sort === "top" ? "font-semibold" : ""}
            >
              Top comments
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setSort("newest")}
              className={sort === "newest" ? "font-semibold" : ""}
            >
              Newest first
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Comment input */}
      <div className="flex gap-3">
        <UserAvatar
          src={session?.user.image}
          name={session?.user.name}
          size="sm"
          className="shrink-0 mt-1"
        />
        <div className="flex-1 space-y-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onFocus={() => {
              if (!session) {
                toast.info("Sign in to comment");
                return;
              }
              setFocused(true);
            }}
            placeholder="Add a comment..."
            rows={focused ? 3 : 1}
            className={[
              "resize-none text-sm transition-all min-h-0",
              !focused && "border-transparent bg-transparent shadow-none px-0 focus-visible:border-border focus-visible:bg-background focus-visible:shadow-sm focus-visible:px-3",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          {focused && (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFocused(false);
                  setBody("");
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!body.trim() || addComment.isPending}
                onClick={handlePost}
              >
                {addComment.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Comment"
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Comments list */}
      {isLoading ? (
        <div className="space-y-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-3.5 w-full rounded" />
                <Skeleton className="h-3.5 w-3/4 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <MessageSquare className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            No comments yet. Be the first!
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              videoId={videoId}
              videoOwnerId={videoOwnerId}
              depth={0}
            />
          ))}
          <InfiniteScrollSentinel
            onLoadMore={fetchNextPage}
            hasMore={!!hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
          />
        </div>
      )}
    </div>
  );
}