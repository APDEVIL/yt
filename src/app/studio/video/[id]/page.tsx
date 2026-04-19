"use client";

import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ThumbnailUpload } from "@/components/upload/thumbnail-upload";
import { parseTags } from "@/server/lib/utils";
import { ArrowLeft, ExternalLink, Loader2, Save, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type VideoStatus = "draft" | "published" | "private";

export default function EditVideoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: video, isLoading } = api.video.byId.useQuery({ id });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [status, setStatus] = useState<VideoStatus>("draft");
  const [dirty, setDirty] = useState(false);

  // Hydrate form once video loads
  useEffect(() => {
    if (video) {
      setTitle(video.title);
      setDescription(video.description ?? "");
      setThumbnailUrl(video.thumbnailUrl ?? null);
      setTags(video.tags ?? []);
      
      // Map processing state to draft for the dropdown to prevent UI breaking
      setStatus(video.status === "processing" ? "draft" : (video.status as VideoStatus));
    }
  }, [video]);

  const update = api.video.update.useMutation({
    onSuccess: () => {
      toast.success("Changes saved");
      setDirty(false);
    },
    onError: (e) => toast.error(`Save failed: ${e.message}`),
  });

  const deleteVideo = api.video.delete.useMutation({
    onSuccess: () => {
      toast.success("Video deleted");
      router.push("/studio");
    },
    onError: (e) => toast.error(`Delete failed: ${e.message}`),
  });

  const handleSave = () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    update.mutate({
      id,
      title: title.trim(),
      description: description.trim() || undefined,
      thumbnailUrl: thumbnailUrl ?? undefined,
      tags,
      status: status, // Passed the dropdown state here
    });
  };

  const addTag = () => {
    const cleaned = parseTags(tagInput);
    setTags((prev) => [...new Set([...prev, ...cleaned])].slice(0, 15));
    setTagInput("");
    setDirty(true);
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
    setDirty(true);
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!video) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="font-medium">Video not found</p>
        <Button variant="ghost" asChild>
          <Link href="/studio">Back to studio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/studio">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold line-clamp-1">{video.title}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <StatusBadge status={video.status} />
              <span className="text-xs text-muted-foreground capitalize">
                {video.type}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {video.status === "published" && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/watch/${id}`} target="_blank">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                View
              </Link>
            </Button>
          )}

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive gap-1.5">
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this video?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. The video will be permanently
                  removed from VidFlow and all playlists.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteVideo.mutate({ id })}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deleteVideo.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Delete video"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            onClick={handleSave}
            disabled={update.isPending || !dirty}
            size="sm"
            className="gap-1.5"
          >
            {update.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save changes
          </Button>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        {/* Left */}
        <div className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
              maxLength={200}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="desc">Description</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => { setDescription(e.target.value); setDirty(true); }}
              rows={6}
              maxLength={5000}
              className="resize-none"
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add tags, separate by comma"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <Button variant="outline" onClick={addTag} disabled={!tagInput.trim()}>
                Add
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1.5 pr-1 text-xs">
                    #{tag}
                    <button onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Visibility Dropdown */}
          <div className="space-y-2">
            <Label>Visibility</Label>
            <Select
              value={status}
              onValueChange={(value: VideoStatus) => {
                setStatus(value);
                setDirty(true);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select visibility" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="published">
                  <div className="flex flex-col">
                    <span className="font-medium">Public</span>
                    <span className="text-xs text-muted-foreground">Visible to everyone</span>
                  </div>
                </SelectItem>
                <SelectItem value="private">
                  <div className="flex flex-col">
                    <span className="font-medium">Private</span>
                    <span className="text-xs text-muted-foreground">Only visible to you</span>
                  </div>
                </SelectItem>
                <SelectItem value="draft">
                  <div className="flex flex-col">
                    <span className="font-medium">Draft</span>
                    <span className="text-xs text-muted-foreground">Not ready for the public</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Right — thumbnail */}
        <div className="space-y-3">
          <Label>Thumbnail</Label>
          <ThumbnailUpload
            value={thumbnailUrl}
            onChange={(url) => { setThumbnailUrl(url); setDirty(true); }}
          />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, "default" | "secondary" | "outline"> = {
    published: "default",
    draft: "secondary",
    private: "outline",
    processing: "outline",
  };
  return (
    <Badge variant={map[status] ?? "secondary"} className="text-xs capitalize">
      {status}
    </Badge>
  );
}