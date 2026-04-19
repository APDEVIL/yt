"use client";

import { VideoGrid } from "@/components/video/video-grid";
import { api } from "@/trpc/react";
import { Flame } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type VideoType = "long" | "short";

export default function TrendingPage() {
  const [type, setType] = useState<VideoType>("long");

  const { data, isLoading } = api.video.trending.useQuery({ limit: 40, type });

  return (
    <div className="space-y-6 py-6 px-4 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Flame className="h-6 w-6 text-orange-500" />
          <h1 className="text-xl font-bold">Trending</h1>
        </div>

        {/* Type toggle */}
        <div className="flex items-center rounded-full border p-1 gap-1">
          {(["long", "short"] as VideoType[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-all",
                type === t
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t === "long" ? "Videos" : "Shorts"}
            </button>
          ))}
        </div>
      </div>

      <VideoGrid videos={data ?? []} isLoading={isLoading} />
    </div>
  );
}