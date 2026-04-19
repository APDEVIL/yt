import { TRPCError } from "@trpc/server";
import { and, desc, eq, gt, ilike, lt, or, sql } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import {
  likes,
  notifications,
  subscriptions,
  userProfiles,
  videos,
  watchHistory,
} from "@/server/db/schema";

export const videoRouter = createTRPCRouter({
  // ─── Create (after UploadThing upload) ──────────────────────────────────────
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        videoUrl: z.string().url(),
        thumbnailUrl: z.string().url().optional(),
        duration: z.number().int().positive().optional(),
        type: z.enum(["long", "short"]).default("long"),
        tags: z.array(z.string()).max(15).default([]),
        categoryId: z.string().uuid().optional(),
        status: z.enum(["draft", "published"]).default("draft"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [video] = await ctx.db
        .insert(videos)
        .values({
          ...input,
          userId: ctx.session.user.id,
          publishedAt:
            input.status === "published" ? new Date() : undefined,
        })
        .returning();

      // Notify subscribers if publishing immediately
      if (input.status === "published") {
        const subs = await ctx.db
          .select({ subscriberId: subscriptions.subscriberId })
          .from(subscriptions)
          .where(
            and(
              eq(subscriptions.channelId, ctx.session.user.id),
              eq(subscriptions.notificationsEnabled, true),
            ),
          );

        if (subs.length > 0) {
          await ctx.db.insert(notifications).values(
            subs.map((s) => ({
              recipientId: s.subscriberId,
              actorId: ctx.session.user.id,
              type: "new_video" as const,
              videoId: video!.id,
              message: `uploaded a new video: ${input.title}`,
            })),
          );
        }
      }

      return video;
    }),

  // ─── Update ──────────────────────────────────────────────────────────────────
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        thumbnailUrl: z.string().url().optional(),
        tags: z.array(z.string()).max(15).optional(),
        categoryId: z.string().uuid().optional(),
        status: z.enum(["draft", "published", "private"]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.query.videos.findFirst({
        where: eq(videos.id, id),
      });

      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      if (existing.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      const wasUnpublished = existing.status !== "published";
      const isNowPublished = data.status === "published";

      const [updated] = await ctx.db
        .update(videos)
        .set({
          ...data,
          publishedAt:
            wasUnpublished && isNowPublished
              ? new Date()
              : existing.publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(videos.id, id))
        .returning();

      // Notify subscribers on first publish
      if (wasUnpublished && isNowPublished) {
        const subs = await ctx.db
          .select({ subscriberId: subscriptions.subscriberId })
          .from(subscriptions)
          .where(
            and(
              eq(subscriptions.channelId, ctx.session.user.id),
              eq(subscriptions.notificationsEnabled, true),
            ),
          );

        if (subs.length > 0) {
          await ctx.db.insert(notifications).values(
            subs.map((s) => ({
              recipientId: s.subscriberId,
              actorId: ctx.session.user.id,
              type: "new_video" as const,
              videoId: id,
              message: `uploaded a new video: ${updated!.title}`,
            })),
          );
        }
      }

      return updated;
    }),

  // ─── Delete ──────────────────────────────────────────────────────────────────
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.videos.findFirst({
        where: eq(videos.id, input.id),
      });

      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      if (existing.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      await ctx.db.delete(videos).where(eq(videos.id, input.id));
      return { success: true };
    }),

  // ─── Get single video ────────────────────────────────────────────────────────
  // ─── Get single video ────────────────────────────────────────────────────────
  byId: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const video = await ctx.db.query.videos.findFirst({
        where: and(
          eq(videos.id, input.id),
          or(
            eq(videos.status, "published"),
            // owner can always see their own video
            ctx.session
              ? eq(videos.userId, ctx.session.user.id)
              : sql`false`,
          ),
        ),
      });

      if (!video) throw new TRPCError({ code: "NOT_FOUND" });

      // 👇 FIX: Added 'await' here so the server actually finishes the update
      await ctx.db
        .update(videos)
        .set({ viewCount: sql`${videos.viewCount} + 1` })
        .where(eq(videos.id, input.id));

      // Check if current user liked this video
      let isLiked = false;
      if (ctx.session) {
        const like = await ctx.db.query.likes.findFirst({
          where: and(
            eq(likes.userId, ctx.session.user.id),
            eq(likes.videoId, input.id),
          ),
        });
        isLiked = !!like;
      }

      // Fetch channel info
      const channel = await ctx.db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, video.userId),
      });

      return { ...video, isLiked, channel };
    }),

  // ─── Home feed (published, long-form, paginated) ─────────────────────────────
  feed: publicProcedure
    .input(
      z.object({
        cursor: z.string().uuid().optional(), // last video's id
        limit: z.number().int().min(1).max(50).default(20),
        categoryId: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor, categoryId } = input;

      const rows = await ctx.db.query.videos.findMany({
        where: and(
          eq(videos.status, "published"),
          eq(videos.type, "long"),
          categoryId ? eq(videos.categoryId, categoryId) : undefined,
          cursor
            ? lt(videos.publishedAt, sql`(SELECT published_at FROM videos WHERE id = ${cursor})`)
            : undefined,
        ),
        orderBy: [desc(videos.publishedAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;

      return {
        items,
        nextCursor: hasMore ? items[items.length - 1]?.id : undefined,
      };
    }),

  // ─── Trending (most views in last 7 days) ────────────────────────────────────
  trending: publicProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(20),
        type: z.enum(["long", "short"]).default("long"),
      }),
    )
    .query(async ({ ctx, input }) => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      return ctx.db.query.videos.findMany({
        where: and(
          eq(videos.status, "published"),
          eq(videos.type, input.type),
          gt(videos.publishedAt, sevenDaysAgo),
        ),
        orderBy: [desc(videos.viewCount), desc(videos.publishedAt)],
        limit: input.limit,
      });
    }),

  // ─── Subscription feed ───────────────────────────────────────────────────────
  subscriptionFeed: protectedProcedure
    .input(
      z.object({
        cursor: z.string().uuid().optional(),
        limit: z.number().int().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor } = input;

      const subs = await ctx.db
        .select({ channelId: subscriptions.channelId })
        .from(subscriptions)
        .where(eq(subscriptions.subscriberId, ctx.session.user.id));

      const channelIds = subs.map((s) => s.channelId);
      if (channelIds.length === 0) return { items: [], nextCursor: undefined };

      const rows = await ctx.db.query.videos.findMany({
        where: and(
          eq(videos.status, "published"),
          sql`${videos.userId} = ANY(${sql.raw(`ARRAY[${channelIds.map((id) => `'${id}'`).join(",")}]::text[]`)})`,
          cursor
            ? lt(videos.publishedAt, sql`(SELECT published_at FROM videos WHERE id = ${cursor})`)
            : undefined,
        ),
        orderBy: [desc(videos.publishedAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id : undefined };
    }),

  // ─── Channel videos ──────────────────────────────────────────────────────────
  byChannel: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        cursor: z.string().uuid().optional(),
        limit: z.number().int().min(1).max(50).default(20),
        type: z.enum(["long", "short"]).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor, userId, type } = input;
      const isOwner = ctx.session?.user.id === userId;

      const rows = await ctx.db.query.videos.findMany({
        where: and(
          eq(videos.userId, userId),
          isOwner ? undefined : eq(videos.status, "published"),
          type ? eq(videos.type, type) : undefined,
          cursor
            ? lt(videos.createdAt, sql`(SELECT created_at FROM videos WHERE id = ${cursor})`)
            : undefined,
        ),
        orderBy: [desc(videos.createdAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id : undefined };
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

  // ─── Save watch progress ─────────────────────────────────────────────────────
  saveProgress: protectedProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        watchedSeconds: z.number().int().min(0),
        duration: z.number().int().positive(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const completed = input.watchedSeconds / input.duration >= 0.9;

      const existing = await ctx.db.query.watchHistory.findFirst({
        where: and(
          eq(watchHistory.userId, ctx.session.user.id),
          eq(watchHistory.videoId, input.videoId),
        ),
      });

      if (existing) {
        await ctx.db
          .update(watchHistory)
          .set({
            watchedSeconds: input.watchedSeconds,
            completed,
            watchedAt: new Date(),
          })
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

  // ─── Watch history ───────────────────────────────────────────────────────────
  history: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(20),
        cursor: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor } = input;

      const rows = await ctx.db
        .select({
          history: watchHistory,
          video: videos,
        })
        .from(watchHistory)
        .innerJoin(videos, eq(watchHistory.videoId, videos.id))
        .where(
          and(
            eq(watchHistory.userId, ctx.session.user.id),
            cursor
              ? lt(watchHistory.watchedAt, sql`(SELECT watched_at FROM watch_history WHERE id = ${cursor})`)
              : undefined,
          ),
        )
        .orderBy(desc(watchHistory.watchedAt))
        .limit(limit + 1);

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.history.id : undefined };
    }),

  // ─── Liked videos ────────────────────────────────────────────────────────────
  liked: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(50).default(20), cursor: z.string().uuid().optional() }))
    .query(async ({ ctx, input }) => {
      const { limit, cursor } = input;

      const rows = await ctx.db
        .select({ like: likes, video: videos })
        .from(likes)
        .innerJoin(videos, eq(likes.videoId, videos.id))
        .where(
          and(
            eq(likes.userId, ctx.session.user.id),
            cursor
              ? lt(likes.createdAt, sql`(SELECT created_at FROM likes WHERE id = ${cursor})`)
              : undefined,
          ),
        )
        .orderBy(desc(likes.createdAt))
        .limit(limit + 1);

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.like.id : undefined };
    }),
});