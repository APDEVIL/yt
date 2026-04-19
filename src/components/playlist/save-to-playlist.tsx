"use client";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { BookmarkPlus, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Props {
  videoId: string;
}

export function SaveToPlaylist({ videoId }: Props) {
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const { data: playlists, isLoading, refetch } = api.playlist.mine.useQuery(
    undefined,
    { enabled: !!session && open },
  );

  const addVideo = api.playlist.addVideo.useMutation({
    onSuccess: () => toast.success("Added to playlist"),
    onError: (e) => {
      if (e.message.includes("already")) toast.info("Already in this playlist");
      else toast.error("Failed to add");
    },
  });

  const removeVideo = api.playlist.removeVideo.useMutation({
    onSuccess: () => toast.success("Removed from playlist"),
    onError: () => toast.error("Failed to remove"),
  });

  const createPlaylist = api.playlist.create.useMutation({
    onSuccess: async () => {
      setNewTitle("");
      setCreating(false);
      await refetch();
      toast.success("Playlist created");
    },
    onError: () => toast.error("Failed to create playlist"),
  });

  if (!session) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <BookmarkPlus className="h-4 w-4" />
          Save
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-72 p-0" align="end">
        <div className="px-4 py-3 text-sm font-medium">Save to playlist</div>
        <Separator />

        <div className="max-h-64 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : playlists && playlists.length > 0 ? (
            <div className="py-2">
              {playlists.map((pl) => {
                const isInPlaylist = false; // TODO: track this per video

                return (
                  <label
                    key={pl.id}
                    className="flex cursor-pointer items-center gap-3 px-4 py-2 text-sm hover:bg-muted transition-colors"
                  >
                    <Checkbox
                      checked={isInPlaylist}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          addVideo.mutate({ playlistId: pl.id, videoId });
                        } else {
                          removeVideo.mutate({ playlistId: pl.id, videoId });
                        }
                      }}
                    />
                    <span className="flex-1 truncate">{pl.title}</span>
                    {!pl.isPublic && (
                      <span className="text-[10px] text-muted-foreground">Private</span>
                    )}
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              No playlists yet
            </p>
          )}
        </div>

        <Separator />

        {/* Create new playlist */}
        <div className="p-3">
          {creating ? (
            <div className="flex gap-2">
              <Input
                placeholder="Playlist name"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newTitle.trim()) {
                    createPlaylist.mutate({ title: newTitle.trim() });
                  }
                }}
                autoFocus
                className="h-8 text-sm"
              />
              <Button
                size="sm"
                className="h-8 shrink-0"
                disabled={!newTitle.trim() || createPlaylist.isPending}
                onClick={() => createPlaylist.mutate({ title: newTitle.trim() })}
              >
                {createPlaylist.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Create"
                )}
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 text-sm"
              onClick={() => setCreating(true)}
            >
              <Plus className="h-4 w-4" />
              New playlist
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}