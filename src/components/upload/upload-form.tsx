"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ThumbnailUpload } from "./thumbnail-upload";
import { api } from "@/trpc/react";
import { parseTags } from "@/server/lib/utils";
import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface Props {
  videoUrl: string;
  fileName: string;
  duration?: number;
  type: "long" | "short";
}

export function UploadForm({ videoUrl, fileName, duration, type }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(
    fileName.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
  );
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [publishNow, setPublishNow] = useState(false);

  const create = api.video.create.useMutation({
    onSuccess: (video) => {
      toast.success(
        publishNow ? "Video published!" : "Draft saved",
        { description: title },
      );
      router.push(publishNow ? `/watch/${video?.id}` : "/studio");
    },
    onError: (e) => toast.error(`Failed to save: ${e.message}`),
  });

  const addTag = () => {
    const cleaned = parseTags(tagInput);
    const newTags = [...new Set([...tags, ...cleaned])].slice(0, 15);
    setTags(newTags);
    setTagInput("");
  };

  const removeTag = (tag: string) =>
    setTags((prev) => prev.filter((t) => t !== tag));

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    create.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      videoUrl,
      thumbnailUrl: thumbnailUrl ?? undefined,
      duration,
      type,
      tags,
      status: publishNow ? "published" : "draft",
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
      {/* Left — form fields */}
      <div className="space-y-6">
        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title">
            Title <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a title that describes your video"
            maxLength={200}
            className="text-base"
          />
          <p className="text-right text-xs text-muted-foreground">
            {title.length}/200
          </p>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell viewers about your video"
            rows={5}
            maxLength={5000}
            className="resize-none"
          />
          <p className="text-right text-xs text-muted-foreground">
            {description.length}/5000
          </p>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <Label>Tags</Label>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Add tags separated by commas"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={addTag}
              disabled={!tagInput.trim() || tags.length >= 15}
            >
              Add
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="gap-1.5 pr-1 text-xs"
                >
                  #{tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="rounded-sm hover:text-destructive transition-colors"
                    aria-label={`Remove ${tag}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {tags.length}/15 tags
          </p>
        </div>

        <Separator />

        {/* Publish toggle */}
        <div className="flex items-center justify-between rounded-xl border p-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium">
              {publishNow ? "Publish now" : "Save as draft"}
            </p>
            <p className="text-xs text-muted-foreground">
              {publishNow
                ? "Your video will be visible to everyone immediately"
                : "Only you can see this until you publish"}
            </p>
          </div>
          <Switch
            checked={publishNow}
            onCheckedChange={setPublishNow}
            aria-label="Publish toggle"
          />
        </div>

        {/* Submit */}
        <Button
          onClick={handleSubmit}
          disabled={create.isPending || !title.trim()}
          className="w-full sm:w-auto"
          size="lg"
        >
          {create.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : publishNow ? (
            "Publish video"
          ) : (
            "Save draft"
          )}
        </Button>
      </div>

      {/* Right — thumbnail */}
      <div className="space-y-3">
        <Label>Thumbnail</Label>
        <ThumbnailUpload value={thumbnailUrl} onChange={setThumbnailUrl} />
        <p className="text-xs text-muted-foreground">
          A great thumbnail stands out and gets more clicks. Upload a custom
          image or we'll generate one from your video.
        </p>
      </div>
    </div>
  );
}