"use client";

import { useUploadThing } from "@/lib/uploadthing";
import { cn } from "@/lib/utils";
import { CloudUpload, File, Loader2, X } from "lucide-react";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

interface Props {
  type: "videoUploader" | "shortUploader";
  onUploadComplete: (url: string, fileName: string) => void;
}

export function UploadDropzone({ type, onUploadComplete }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const { startUpload } = useUploadThing(type, {
    onUploadProgress: (p) => setProgress(p),
    onClientUploadComplete: (res) => {
      const result = res?.[0];
      if (result) {
        onUploadComplete(result.url, result.name);
        toast.success("Video uploaded successfully");
      }
      setUploading(false);
    },
    onUploadError: (err) => {
      toast.error(`Upload failed: ${err.message}`);
      setUploading(false);
      setFile(null);
      setProgress(0);
    },
  });

  const onDrop = useCallback(
    async (accepted: File[]) => {
      const picked = accepted[0];
      if (!picked) return;
      setFile(picked);
      setUploading(true);
      setProgress(0);
      await startUpload([picked]);
    },
    [startUpload],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [".mp4", ".mov", ".webm", ".avi", ".mkv"] },
    maxFiles: 1,
    disabled: uploading,
    maxSize: type === "shortUploader" ? 256 * 1024 * 1024 : 2048 * 1024 * 1024,
  });

  const removeFile = () => {
    setFile(null);
    setProgress(0);
    setUploading(false);
  };

  if (file && uploading) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-muted p-10 text-center space-y-5">
        <div className="flex items-center justify-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-foreground truncate max-w-xs mx-auto">
            {file.name}
          </p>
          <p className="text-xs text-muted-foreground">
            Uploading... {Math.round(progress)}%
          </p>
        </div>
        <Progress value={progress} className="h-2 max-w-sm mx-auto" />
      </div>
    );
  }

  if (file && !uploading) {
    return (
      <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-8 text-center space-y-3">
        <div className="flex items-center justify-center gap-3">
          <File className="h-8 w-8 text-primary" />
          <div className="text-left">
            <p className="text-sm font-medium truncate max-w-[200px]">{file.name}</p>
            <p className="text-xs text-muted-foreground">
              {(file.size / (1024 * 1024)).toFixed(1)} MB — ready
            </p>
          </div>
          <button
            onClick={removeFile}
            className="ml-2 rounded-full p-1 hover:bg-muted transition-colors"
            aria-label="Remove file"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        "rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-all duration-200",
        "hover:border-primary/60 hover:bg-primary/5",
        isDragActive
          ? "border-primary bg-primary/10 scale-[1.01]"
          : "border-muted-foreground/25 bg-muted/30",
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-4">
        <div
          className={cn(
            "flex h-16 w-16 items-center justify-center rounded-full transition-colors",
            isDragActive ? "bg-primary/20" : "bg-muted",
          )}
        >
          <CloudUpload
            className={cn(
              "h-8 w-8 transition-colors",
              isDragActive ? "text-primary" : "text-muted-foreground",
            )}
          />
        </div>
        <div className="space-y-1.5">
          <p className="text-base font-semibold">
            {isDragActive ? "Drop it here" : "Drag & drop your video"}
          </p>
          <p className="text-sm text-muted-foreground">
            or{" "}
            <span className="text-primary font-medium underline-offset-2 hover:underline">
              browse files
            </span>
          </p>
        </div>
        <div className="text-xs text-muted-foreground space-y-0.5">
          <p>MP4, MOV, WebM, AVI, MKV</p>
          <p>
            Max size:{" "}
            {type === "shortUploader" ? "256 MB" : "2 GB"}
          </p>
        </div>
      </div>
    </div>
  );
}