import { formatCount, formatDuration } from "@/server/lib/utils";
import type { Video } from "@/server/db/schema";
import { TimeAgo } from "@/components/ui/time-ago";
import { UserAvatar } from "@/components/ui/avatar";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface Props {
  video: Video & {
    channel?: {
      handle: string;
      displayName: string | null;
      avatarUrl: string | null;
    } | null;
  };
  className?: string;
  layout?: "grid" | "list";
}

export function VideoCard({ video, className, layout = "grid" }: Props) {
  if (layout === "list") {
    return (
      <div className={cn("flex gap-3 group", className)}>
        <Link href={`/watch/${video.id}`} className="relative shrink-0 w-40 sm:w-48 aspect-video rounded-lg overflow-hidden bg-muted">
          <ThumbnailImage video={video} />
        </Link>
        <div className="flex flex-col gap-1 min-w-0 py-0.5">
          <Link href={`/watch/${video.id}`}>
            <p className="text-sm font-medium line-clamp-2 leading-snug group-hover:text-primary transition-colors">
              {video.title}
            </p>
          </Link>
          <ChannelLine video={video} />
          <MetaLine video={video} />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("group flex flex-col gap-2.5", className)}>
      <Link
        href={`/watch/${video.id}`}
        className="relative block aspect-video w-full rounded-xl overflow-hidden bg-muted"
      >
        <ThumbnailImage video={video} />
      </Link>
      <div className="flex gap-2.5 min-w-0">
        {video.channel && (
          <Link href={`/channel/${video.channel.handle}`} className="shrink-0 mt-0.5">
            <UserAvatar
              src={video.channel.avatarUrl}
              name={video.channel.displayName}
              size="sm"
            />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <Link href={`/watch/${video.id}`}>
            <p className="text-sm font-medium line-clamp-2 leading-snug group-hover:text-primary transition-colors">
              {video.title}
            </p>
          </Link>
          <ChannelLine video={video} />
          <MetaLine video={video} />
        </div>
      </div>
    </div>
  );
}

function ThumbnailImage({ video }: { video: Video }) {
  return (
    <>
      {video.thumbnailUrl ? (
        <Image
          src={video.thumbnailUrl}
          alt={video.title}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <span className="text-xs text-muted-foreground">No thumbnail</span>
        </div>
      )}
      {video.duration && (
        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
          {formatDuration(video.duration)}
        </span>
      )}
    </>
  );
}

function ChannelLine({ video }: { video: Props["video"] }) {
  if (!video.channel) return null;
  return (
    <Link
      href={`/channel/${video.channel.handle}`}
      className="mt-0.5 block text-xs text-muted-foreground hover:text-foreground transition-colors truncate"
    >
      {video.channel.displayName ?? video.channel.handle}
    </Link>
  );
}

function MetaLine({ video }: { video: Video }) {
  return (
    <p className="text-xs text-muted-foreground flex items-center gap-1">
      <span>{formatCount(video.viewCount)} views</span>
      <span aria-hidden>·</span>
      <TimeAgo date={video.publishedAt ?? video.createdAt} />
    </p>
  );
}