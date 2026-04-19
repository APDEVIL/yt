"use client";

import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { UploadForm } from "@/components/upload/upload-form";
import { Badge } from "@/components/ui/badge";
import { Clapperboard } from "lucide-react";
import { useState } from "react";

type UploadType = "long" | "short";

interface UploadedFile {
  url: string;
  fileName: string;
  type: UploadType;
}

export default function UploadPage() {
  const [uploadType, setUploadType] = useState<UploadType>("long");
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);

  if (uploaded) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Video details</h1>
          <Badge variant={uploaded.type === "short" ? "secondary" : "default"}>
            {uploaded.type === "short" ? "Short" : "Long-form"}
          </Badge>
        </div>
        <UploadForm
          videoUrl={uploaded.url}
          fileName={uploaded.fileName}
          type={uploaded.type}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Upload video</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Share your content with the world
        </p>
      </div>

      {/* Type selector */}
      <div className="flex gap-3">
        {(["long", "short"] as UploadType[]).map((t) => (
          <button
            key={t}
            onClick={() => setUploadType(t)}
            className={[
              "flex-1 rounded-xl border-2 p-4 text-left transition-all",
              uploadType === t
                ? "border-primary bg-primary/5"
                : "border-muted hover:border-muted-foreground/40",
            ].join(" ")}
          >
            <div className="flex items-center gap-2 mb-1">
              <Clapperboard className="h-4 w-4" />
              <span className="font-semibold capitalize">{t}-form</span>
              {t === "short" && (
                <Badge variant="secondary" className="text-[10px] py-0">
                  ≤ 3 min
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {t === "long"
                ? "Standard videos up to 2 GB"
                : "Short clips up to 256 MB"}
            </p>
          </button>
        ))}
      </div>

      {/* Dropzone */}
      <UploadDropzone
        type={uploadType === "short" ? "shortUploader" : "videoUploader"}
        onUploadComplete={(url, fileName) =>
          setUploaded({ url, fileName, type: uploadType })
        }
      />

      {/* Tips */}
      <div className="rounded-xl bg-muted/50 p-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Tips for great uploads
        </p>
        <ul className="space-y-1.5 text-xs text-muted-foreground">
          <li>· Use MP4 (H.264) for best compatibility</li>
          <li>· Upload a custom 1280×720 thumbnail for more clicks</li>
          <li>· Add tags to help viewers discover your content</li>
          <li>
            · Shorts are vertical (9:16) videos under 3 minutes
          </li>
        </ul>
      </div>
    </div>
  );
}