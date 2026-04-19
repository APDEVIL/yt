"use client";

import { UserAvatar } from "@/components/ui/avatar";
import { SubscribeButton } from "./subscribe-button";
import { formatCount } from "@/server/lib/utils";
import type { UserProfile } from "@/server/db/schema";
import { useSession } from "@/hooks/use-session";
import { Camera, Link2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Props {
  profile: UserProfile & { isSubscribed: boolean };
  isOwner: boolean;
}

export function ChannelHeader({ profile, isOwner }: Props) {
  return (
    <div className="w-full">
      {/* Banner */}
      <div className="relative h-32 sm:h-44 w-full overflow-hidden rounded-xl bg-muted">
        {profile.bannerUrl ? (
          <Image
            src={profile.bannerUrl}
            alt="Channel banner"
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-muted to-muted-foreground/20" />
        )}
        {isOwner && (
          <Link
            href="/settings"
            className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/80 transition-colors"
          >
            <Camera className="h-3.5 w-3.5" />
            Edit banner
          </Link>
        )}
      </div>

      {/* Channel info row */}
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
        {/* Avatar */}
        <div className="relative -mt-10 sm:-mt-14 ml-4 shrink-0">
          <UserAvatar
            src={profile.avatarUrl}
            name={profile.displayName}
            size="xl"
            className="ring-4 ring-background"
          />
          {isOwner && (
            <Link
              href="/settings"
              className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-muted border hover:bg-muted/80 transition-colors"
              aria-label="Edit avatar"
            >
              <Camera className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* Text + actions */}
        <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">
              {profile.displayName ?? profile.handle}
            </h1>
            <p className="text-sm text-muted-foreground">@{profile.handle}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {formatCount(profile.subscriberCount)} subscriber
              {profile.subscriberCount !== 1 ? "s" : ""}
              {" · "}
              {formatCount(profile.totalViews)} views
            </p>
            {profile.bio && (
              <p className="mt-2 text-sm text-foreground/80 line-clamp-2 max-w-xl">
                {profile.bio}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner ? (
              <Link
                href="/settings"
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium",
                  "hover:bg-muted transition-colors",
                )}
              >
                Customize channel
              </Link>
            ) : (
              <SubscribeButton
                channelId={profile.userId}
                initialSubscribed={profile.isSubscribed}
                initialCount={profile.subscriberCount}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}