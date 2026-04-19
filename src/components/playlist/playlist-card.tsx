import { formatCount } from "@/server/lib/utils";
import type { Playlist } from "@/server/db/schema";
import { ListVideo, Lock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Props {
  playlist: Playlist;
  className?: string;
}

export function PlaylistCard({ playlist, className }: Props) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className={cn(
        "group block rounded-xl overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {/* Thumbnail stack effect */}
      <div className="relative aspect-video w-full bg-muted rounded-xl overflow-hidden">
        {playlist.thumbnailUrl ? (
          <Image
            src={playlist.thumbnailUrl}
            alt={playlist.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-muted">
            <ListVideo className="h-10 w-10 text-muted-foreground" />
          </div>
        )}

        {/* Stacked pages effect */}
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-background/60 backdrop-blur-sm" />
        <div className="absolute inset-x-1 bottom-1.5 h-1.5 rounded-b-lg bg-background/40 backdrop-blur-sm" />

        {/* Video count overlay */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 text-xs font-medium text-white">
          <ListVideo className="h-3.5 w-3.5" />
          {playlist.videoCount}
        </div>

        {/* Private badge */}
        {!playlist.isPublic && (
          <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
            <Lock className="h-3 w-3" />
            Private
          </div>
        )}
      </div>

      {/* Meta */}
      <div className="mt-2.5 space-y-0.5 px-0.5">
        <p className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary transition-colors">
          {playlist.title}
        </p>
        {playlist.description && (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {playlist.description}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          {formatCount(playlist.videoCount)} video{playlist.videoCount !== 1 ? "s" : ""}
        </p>
      </div>
    </Link>
  );
}