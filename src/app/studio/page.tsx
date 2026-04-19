import { getSession } from "@/server/better-auth/server";
import { api } from "@/trpc/server";
import { redirect } from "next/navigation";
import { formatCount, formatDuration, timeAgo } from "@/server/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Eye,
  MessageSquare,
  Pencil,
  ThumbsUp,
  TrendingUp,
  Upload,
  Users,
  Video,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default async function StudioPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const [channelVideos, profile] = await Promise.all([
    api.video.byChannel({ userId: session.user.id, limit: 20 }),
    api.user.me(),
  ]);

  const videos = channelVideos.items;

  // Aggregate stats
  const totalViews = videos.reduce((s, v) => s + v.viewCount, 0);
  const totalLikes = videos.reduce((s, v) => s + v.likeCount, 0);
  const totalComments = videos.reduce((s, v) => s + v.commentCount, 0);

  const stats = [
    {
      label: "Subscribers",
      value: formatCount(profile.subscriberCount),
      icon: Users,
      color: "text-blue-500",
    },
    {
      label: "Total views",
      value: formatCount(totalViews),
      icon: Eye,
      color: "text-green-500",
    },
    {
      label: "Total likes",
      value: formatCount(totalLikes),
      icon: ThumbsUp,
      color: "text-pink-500",
    },
    {
      label: "Videos",
      value: formatCount(videos.length),
      icon: Video,
      color: "text-purple-500",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Channel dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            @{profile.handle}
          </p>
        </div>
        <Button asChild>
          <Link href="/studio/upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload video
          </Link>
        </Button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border bg-card p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <Icon className={cn("h-4 w-4", stat.color)} />
              </div>
              <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Videos table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your videos</h2>
          <p className="text-sm text-muted-foreground">
            {videos.length} video{videos.length !== 1 ? "s" : ""}
          </p>
        </div>

        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">
            <Video className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="font-medium">No videos yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Upload your first video to get started
            </p>
            <Button asChild className="mt-4">
              <Link href="/studio/upload">Upload now</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="w-[360px]">Video</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Views</TableHead>
                  <TableHead className="text-right">Likes</TableHead>
                  <TableHead className="text-right">Comments</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {videos.map((video) => (
                  <TableRow key={video.id} className="group">
                    {/* Thumbnail + title */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                          {video.thumbnailUrl ? (
                            <Image
                              src={video.thumbnailUrl}
                              alt={video.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <Video className="h-5 w-5 text-muted-foreground/40" />
                            </div>
                          )}
                          {video.duration && (
                            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-medium text-white">
                              {formatDuration(video.duration)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium max-w-[200px]">
                            {video.title}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {video.type}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Status badge */}
                    <TableCell>
                      <StatusBadge status={video.status} />
                    </TableCell>

                    {/* Stats */}
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCount(video.viewCount)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCount(video.likeCount)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {formatCount(video.commentCount)}
                    </TableCell>

                    {/* Date */}
                    <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">
                      {timeAgo(video.createdAt)}
                    </TableCell>

                    {/* Edit */}
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        asChild
                      >
                        <Link href={`/studio/video/${video.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    published: { label: "Published", variant: "default" },
    draft: { label: "Draft", variant: "secondary" },
    private: { label: "Private", variant: "outline" },
    processing: { label: "Processing", variant: "outline" },
  };
  const cfg = map[status] ?? { label: status, variant: "secondary" };
  return <Badge variant={cfg.variant} className="text-xs">{cfg.label}</Badge>;
}

function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}