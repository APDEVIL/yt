import { and, desc, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import { likes, userProfiles, videos, watchHistory } from "@/server/db/schema";

export const shortsRouter = createTRPCRouter({
  // ─── Infinite scroll feed ────────────────────────────────────────────────────
  // Returns one short at a time for the swipe-up feed.
  // cursor = last video's publishedAt ISO string for keyset pagination.
  feed: publicProcedure
    .input(
      z.object({
        cursor: z.string().datetime().optional(),
        limit: z.number().int().min(1).max(10).default(5),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor } = input;

      const rows = await ctx.db.query.videos.findMany({
        where: and(
          eq(videos.status, "published"),
          eq(videos.type, "short"),
          cursor
            ? gt(videos.publishedAt, new Date(cursor))
            : undefined,
        ),
        orderBy: [desc(videos.viewCount), desc(videos.publishedAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;

      // Attach isLiked if user is logged in
      let likedIds = new Set<string>();
      if (ctx.session && items.length > 0) {
        const videoIds = items.map((v) => v.id);
        const userLikes = await ctx.db
          .select({ videoId: likes.videoId })
          .from(likes)
          .where(
            and(
              eq(likes.userId, ctx.session.user.id),
              sql`${likes.videoId} = ANY(${sql.raw(`ARRAY[${videoIds.map((id) => `'${id}'`).join(",")}]::uuid[]`)})`,
            ),
          );
        likedIds = new Set(userLikes.map((l) => l.videoId!));
      }

      const enriched = await Promise.all(
        items.map(async (v) => {
          const channel = await ctx.db.query.userProfiles.findFirst({
            where: eq(userProfiles.userId, v.userId),
            columns: { handle: true, displayName: true, avatarUrl: true },
          });
          return { ...v, isLiked: likedIds.has(v.id), channel };
        }),
      );

      return {
        items: enriched,
        nextCursor: hasMore
          ? items[items.length - 1]?.publishedAt?.toISOString()
          : undefined,
      };
    }),

  // ─── Subscribed channels' shorts ─────────────────────────────────────────────
  subscriptionFeed: protectedProcedure
    .input(
      z.object({
        cursor: z.string().datetime().optional(),
        limit: z.number().int().min(1).max(10).default(5),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor } = input;

      const subs = await ctx.db.query.subscriptions.findMany({
        where: eq(
          (await import("@/server/db/schema")).subscriptions.subscriberId,
          ctx.session.user.id,
        ),
        columns: { channelId: true },
      });

      const channelIds = subs.map((s) => s.channelId);
      if (channelIds.length === 0) return { items: [], nextCursor: undefined };

      const rows = await ctx.db.query.videos.findMany({
        where: and(
          eq(videos.status, "published"),
          eq(videos.type, "short"),
          sql`${videos.userId} = ANY(${sql.raw(`ARRAY[${channelIds.map((id) => `'${id}'`).join(",")}]::text[]`)})`,
          cursor ? gt(videos.publishedAt, new Date(cursor)) : undefined,
        ),
        orderBy: [desc(videos.publishedAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;
      return {
        items,
        nextCursor: hasMore
          ? items[items.length - 1]?.publishedAt?.toISOString()
          : undefined,
      };
    }),

  // ─── Like / Unlike ───────────────────────────────────────────────────────────
  toggleLike: protectedProcedure
    .input(z.object({ videoId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.likes.findFirst({
        where: and(
          eq(likes.userId, ctx.session.user.id),
          eq(likes.videoId, input.videoId),
        ),
      });

      if (existing) {
        await ctx.db.delete(likes).where(eq(likes.id, existing.id));
        await ctx.db
          .update(videos)
          .set({ likeCount: sql`${videos.likeCount} - 1` })
          .where(eq(videos.id, input.videoId));
        return { liked: false };
      }

      await ctx.db.insert(likes).values({
        userId: ctx.session.user.id,
        videoId: input.videoId,
      });
      await ctx.db
        .update(videos)
        .set({ likeCount: sql`${videos.likeCount} + 1` })
        .where(eq(videos.id, input.videoId));

      return { liked: true };
    }),

  // ─── Save short watch progress ───────────────────────────────────────────────
  saveProgress: protectedProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        watchedSeconds: z.number().int().min(0),
        duration: z.number().int().positive(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const completed = input.watchedSeconds / input.duration >= 0.85;

      const existing = await ctx.db.query.watchHistory.findFirst({
        where: and(
          eq(watchHistory.userId, ctx.session.user.id),
          eq(watchHistory.videoId, input.videoId),
        ),
      });

      if (existing) {
        await ctx.db
          .update(watchHistory)
          .set({ watchedSeconds: input.watchedSeconds, completed, watchedAt: new Date() })
          .where(eq(watchHistory.id, existing.id));
      } else {
        await ctx.db.insert(watchHistory).values({
          userId: ctx.session.user.id,
          videoId: input.videoId,
          watchedSeconds: input.watchedSeconds,
          completed,
        });
      }

      return { completed };
    }),
});