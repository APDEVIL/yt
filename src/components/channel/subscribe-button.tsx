"use client";

import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { formatCount } from "@/server/lib/utils";
import { Bell, BellOff, Check, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface Props {
  channelId: string;
  initialSubscribed: boolean;
  initialCount: number;
}

export function SubscribeButton({
  channelId,
  initialSubscribed,
  initialCount,
}: Props) {
  const { session } = useSession();
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [count, setCount] = useState(initialCount);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const toggle = api.subscription.toggle.useMutation({
    onMutate: () => {
      setSubscribed((p) => !p);
      setCount((p) => (subscribed ? p - 1 : p + 1));
    },
    onSuccess: (data) => {
      if (data.subscribed) {
        toast.success("Subscribed!");
      } else {
        toast.success("Unsubscribed");
      }
    },
    onError: () => {
      // revert optimistic
      setSubscribed((p) => !p);
      setCount((p) => (subscribed ? p + 1 : p - 1));
      toast.error("Something went wrong");
    },
  });

  const toggleNotifs = api.subscription.toggleNotifications.useMutation({
    onSuccess: (data) => {
      setNotificationsEnabled(data.notificationsEnabled);
      toast.success(
        data.notificationsEnabled
          ? "Notifications on"
          : "Notifications off",
      );
    },
    onError: () => toast.error("Failed to update notifications"),
  });

  const handleSubscribe = () => {
    if (!session) {
      toast.info("Sign in to subscribe");
      return;
    }
    toggle.mutate({ channelId });
  };

  if (!subscribed) {
    return (
      <Button
        onClick={handleSubscribe}
        disabled={toggle.isPending}
        className="gap-2 rounded-full"
      >
        <UserPlus className="h-4 w-4" />
        Subscribe
        <span className="text-xs opacity-70">
          {formatCount(count)}
        </span>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {/* Subscribed button */}
      <Button
        variant="outline"
        onClick={handleSubscribe}
        disabled={toggle.isPending}
        className="gap-2 rounded-full"
      >
        <Check className="h-4 w-4" />
        Subscribed
        <span className="text-xs opacity-60">
          {formatCount(count)}
        </span>
      </Button>

      {/* Notification bell dropdown */}
      {session && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              aria-label="Notification settings"
            >
              {notificationsEnabled ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() =>
                toggleNotifs.mutate({ channelId })
              }
              className={cn("gap-2", notificationsEnabled && "font-medium")}
            >
              <Bell className="h-4 w-4" />
              {notificationsEnabled
                ? "Turn off notifications"
                : "Turn on notifications"}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleSubscribe}
              className="gap-2 text-destructive focus:text-destructive"
            >
              <BellOff className="h-4 w-4" />
              Unsubscribe
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}