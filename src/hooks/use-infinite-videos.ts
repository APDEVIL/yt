"use client";

import { api } from "@/trpc/react";
import { useEffect, useRef } from "react";

interface UseInfiniteFeedOptions {
  categoryId?: string;
  enabled?: boolean;
}

export function useInfiniteHomeFeed(opts: UseInfiniteFeedOptions = {}) {
  const query = api.video.feed.useInfiniteQuery(
    { limit: 20, categoryId: opts.categoryId },
    {
      getNextPageParam: (last) => last.nextCursor,
      enabled: opts.enabled !== false,
    },
  );

  const videos = query.data?.pages.flatMap((p) => p.items) ?? [];

  return { ...query, videos };
}

export function useInfiniteSubscriptionFeed() {
  const query = api.video.subscriptionFeed.useInfiniteQuery(
    { limit: 20 },
    { getNextPageParam: (last) => last.nextCursor },
  );

  const videos = query.data?.pages.flatMap((p) => p.items) ?? [];
  return { ...query, videos };
}

export function useInfiniteShortsFeed() {
  const query = api.shorts.feed.useInfiniteQuery(
    { limit: 5 },
    { getNextPageParam: (last) => last.nextCursor },
  );

  const shorts = query.data?.pages.flatMap((p) => p.items) ?? [];
  return { ...query, shorts };
}

export function useInfiniteChannelVideos(userId: string, type?: "long" | "short") {
  const query = api.video.byChannel.useInfiniteQuery(
    { userId, limit: 20, type },
    { getNextPageParam: (last) => last.nextCursor },
  );

  const videos = query.data?.pages.flatMap((p) => p.items) ?? [];
  return { ...query, videos };
}

// ── Sentinel hook — fires fetchNextPage when the sentinel div is visible ──────
export function useIntersectionObserver(
  onIntersect: () => void,
  options?: IntersectionObserverInit,
) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) onIntersect();
    }, { threshold: 0.1, ...options });

    observer.observe(el);
    return () => observer.disconnect();
  }, [onIntersect, options]);

  return ref;
}