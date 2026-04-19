"use client";

import { useUploadThing } from "@/lib/uploadthing";
import { cn } from "@/lib/utils";
import { ImagePlus, Loader2, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

interface Props {
  value?: string | null;
  onChange: (url: string | null) => void;
}

export function ThumbnailUpload({ value, onChange }: Props) {
  const [uploading, setUploading] = useState(false);

  const { startUpload } = useUploadThing("thumbnailUploader", {
    onClientUploadComplete: (res) => {
      const url = res?.[0]?.url;
      if (url) {
        onChange(url);
        toast.success("Thumbnail uploaded");
      }
      setUploading(false);
    },
    onUploadError: (err) => {
      toast.error(`Thumbnail upload failed: ${err.message}`);
      setUploading(false);
    },
  });

  const onDrop = useCallback(
    async (accepted: File[]) => {
      const file = accepted[0];
      if (!file) return;
      setUploading(true);
      await startUpload([file]);
    },
    [startUpload],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    maxFiles: 1,
    maxSize: 4 * 1024 * 1024,
    disabled: uploading,
  });

  if (value) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-muted">
        <Image
          src={value}
          alt="Thumbnail preview"
          fill
          className="object-cover"
        />
        <button
          onClick={() => onChange(null)}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90 transition-colors"
          aria-label="Remove thumbnail"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <div
          {...getRootProps()}
          className="absolute inset-0 flex items-end justify-center pb-3 opacity-0 hover:opacity-100 transition-opacity cursor-pointer bg-black/30"
        >
          <input {...getInputProps()} />
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-black">
            Change thumbnail
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-all",
        "hover:border-primary/60 hover:bg-primary/5",
        isDragActive
          ? "border-primary bg-primary/10"
          : "border-muted-foreground/25 bg-muted/30",
        uploading && "pointer-events-none",
      )}
    >
      <input {...getInputProps()} />
      {uploading ? (
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      ) : (
        <>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <ImagePlus className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-medium">
              {isDragActive ? "Drop image here" : "Upload thumbnail"}
            </p>
            <p className="text-xs text-muted-foreground">
              JPG, PNG, WebP · Max 4 MB
            </p>
            <p className="text-xs text-muted-foreground">
              Recommended: 1280 × 720
            </p>
          </div>
        </>
      )}
    </div>
  );
}