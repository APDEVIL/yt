"use client";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { UserAvatar } from "@/components/ui/avatar";
import { TimeAgo } from "@/components/ui/time-ago";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { Bell, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const { session } = useSession();
  const [open, setOpen] = useState(false);

  const { data: unread } = api.notification.unreadCount.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 30_000,
  });

  const { data, isLoading } = api.notification.list.useQuery(
    { limit: 15 },
    { enabled: !!session && open },
  );

  const utils = api.useUtils();

  const markAllRead = api.notification.markAllRead.useMutation({
    onSuccess: () => void utils.notification.unreadCount.invalidate(),
  });

  const markRead = api.notification.markRead.useMutation({
    onSuccess: () => void utils.notification.unreadCount.invalidate(),
  });

  if (!session) return null;

  const count = unread?.count ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground tabular-nums">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm font-semibold">Notifications</span>
          {count > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto py-0.5 px-2 text-xs gap-1"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
            >
              <Check className="h-3 w-3" />
              Mark all read
            </Button>
          )}
        </div>
        <Separator />

        <ScrollArea className="h-80">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              Loading...
            </div>
          ) : !data?.items.length ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bell className="h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">All caught up</p>
            </div>
          ) : (
            <div>
              {data.items.map((n) => (
                <button
                  key={n.id}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted",
                    !n.isRead && "bg-primary/5",
                  )}
                  onClick={() => {
                    if (!n.isRead) markRead.mutate({ id: n.id });
                  }}
                >
                  <UserAvatar
                    src={n.actor?.avatarUrl}
                    name={n.actor?.displayName}
                    size="sm"
                    className="mt-0.5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-snug text-foreground">
                      <span className="font-medium">{n.actor?.displayName ?? "VidFlow"}</span>{" "}
                      {n.message}
                    </p>
                    <TimeAgo date={n.createdAt} className="mt-0.5 text-[11px] text-muted-foreground" />
                  </div>
                  {!n.isRead && (
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}