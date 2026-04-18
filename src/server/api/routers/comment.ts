import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import {
  comments,
  likes,
  notifications,
  userProfiles,
  videos,
} from "@/server/db/schema";

export const commentRouter = createTRPCRouter({
  // ─── List top-level comments for a video ─────────────────────────────────────
  list: publicProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        cursor: z.string().uuid().optional(),
        limit: z.number().int().min(1).max(50).default(20),
        sort: z.enum(["newest", "top"]).default("top"),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { videoId, limit, cursor, sort } = input;

      const rows = await ctx.db.query.comments.findMany({
        where: and(
          eq(comments.videoId, videoId),
          isNull(comments.parentId),
          cursor
            ? sort === "newest"
              ? sql`${comments.createdAt} < (SELECT created_at FROM comments WHERE id = ${cursor})`
              : sql`${comments.likeCount} < (SELECT like_count FROM comments WHERE id = ${cursor})`
            : undefined,
        ),
        orderBy:
          sort === "newest"
            ? [desc(comments.createdAt)]
            : [desc(comments.likeCount), desc(comments.createdAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;

      // Attach author profile and isLiked
      const enriched = await Promise.all(
        items.map(async (c) => {
          const author = await ctx.db.query.userProfiles.findFirst({
            where: eq(userProfiles.userId, c.userId),
            columns: { handle: true, displayName: true, avatarUrl: true },
          });

          let isLiked = false;
          if (ctx.session) {
            const like = await ctx.db.query.likes.findFirst({
              where: and(
                eq(likes.userId, ctx.session.user.id),
                eq(likes.commentId, c.id),
              ),
            });
            isLiked = !!like;
          }

          return { ...c, author, isLiked };
        }),
      );

      return {
        items: enriched,
        nextCursor: hasMore ? items[items.length - 1]?.id : undefined,
      };
    }),

  // ─── List replies for a comment ──────────────────────────────────────────────
  replies: publicProcedure
    .input(
      z.object({
        parentId: z.string().uuid(),
        limit: z.number().int().min(1).max(20).default(10),
        cursor: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { parentId, limit, cursor } = input;

      const rows = await ctx.db.query.comments.findMany({
        where: and(
          eq(comments.parentId, parentId),
          cursor
            ? sql`${comments.createdAt} > (SELECT created_at FROM comments WHERE id = ${cursor})`
            : undefined,
        ),
        orderBy: [asc(comments.createdAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;

      const enriched = await Promise.all(
        items.map(async (c) => {
          const author = await ctx.db.query.userProfiles.findFirst({
            where: eq(userProfiles.userId, c.userId),
            columns: { handle: true, displayName: true, avatarUrl: true },
          });
          return { ...c, author };
        }),
      );

      return { items: enriched, nextCursor: hasMore ? items[items.length - 1]?.id : undefined };
    }),

  // ─── Add comment or reply ─────────────────────────────────────────────────────
  add: protectedProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        body: z.string().min(1).max(2000),
        parentId: z.string().uuid().optional(), // set for replies
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [comment] = await ctx.db
        .insert(comments)
        .values({
          videoId: input.videoId,
          userId: ctx.session.user.id,
          body: input.body,
          parentId: input.parentId,
        })
        .returning();

      // Increment video comment count
      await ctx.db
        .update(videos)
        .set({ commentCount: sql`${videos.commentCount} + 1` })
        .where(eq(videos.id, input.videoId));

      // If reply, increment parent reply count
      if (input.parentId) {
        await ctx.db
          .update(comments)
          .set({ replyCount: sql`${comments.replyCount} + 1` })
          .where(eq(comments.id, input.parentId));
      }

      // Notify video owner (unless self-commenting)
      const video = await ctx.db.query.videos.findFirst({
        where: eq(videos.id, input.videoId),
        columns: { userId: true, title: true },
      });

      if (video && video.userId !== ctx.session.user.id) {
        await ctx.db.insert(notifications).values({
          recipientId: video.userId,
          actorId: ctx.session.user.id,
          type: "new_comment",
          videoId: input.videoId,
          commentId: comment!.id,
          message: input.parentId
            ? "replied to a comment on your video"
            : `commented on your video: ${video.title}`,
        });
      }

      // Notify parent comment author if reply (unless same user)
      if (input.parentId) {
        const parent = await ctx.db.query.comments.findFirst({
          where: eq(comments.id, input.parentId),
          columns: { userId: true },
        });
        if (parent && parent.userId !== ctx.session.user.id) {
          await ctx.db.insert(notifications).values({
            recipientId: parent.userId,
            actorId: ctx.session.user.id,
            type: "new_reply",
            videoId: input.videoId,
            commentId: comment!.id,
            message: "replied to your comment",
          });
        }
      }

      return comment;
    }),

  // ─── Delete comment ───────────────────────────────────────────────────────────
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.db.query.comments.findFirst({
        where: eq(comments.id, input.id),
      });

      if (!comment) throw new TRPCError({ code: "NOT_FOUND" });
      if (comment.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      await ctx.db.delete(comments).where(eq(comments.id, input.id));

      await ctx.db
        .update(videos)
        .set({ commentCount: sql`${videos.commentCount} - 1` })
        .where(eq(videos.id, comment.videoId));

      if (comment.parentId) {
        await ctx.db
          .update(comments)
          .set({ replyCount: sql`${comments.replyCount} - 1` })
          .where(eq(comments.id, comment.parentId));
      }

      return { success: true };
    }),

  // ─── Toggle like on comment ───────────────────────────────────────────────────
  toggleLike: protectedProcedure
    .input(z.object({ commentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.likes.findFirst({
        where: and(
          eq(likes.userId, ctx.session.user.id),
          eq(likes.commentId, input.commentId),
        ),
      });

      if (existing) {
        await ctx.db.delete(likes).where(eq(likes.id, existing.id));
        await ctx.db
          .update(comments)
          .set({ likeCount: sql`${comments.likeCount} - 1` })
          .where(eq(comments.id, input.commentId));
        return { liked: false };
      }

      await ctx.db
        .insert(likes)
        .values({ userId: ctx.session.user.id, commentId: input.commentId });
      await ctx.db
        .update(comments)
        .set({ likeCount: sql`${comments.likeCount} + 1` })
        .where(eq(comments.id, input.commentId));

      return { liked: true };
    }),

  // ─── Pin / Unpin comment (video owner only) ───────────────────────────────────
  togglePin: protectedProcedure
    .input(z.object({ commentId: z.string().uuid(), videoId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const video = await ctx.db.query.videos.findFirst({
        where: eq(videos.id, input.videoId),
        columns: { userId: true },
      });

      if (!video) throw new TRPCError({ code: "NOT_FOUND" });
      if (video.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      const comment = await ctx.db.query.comments.findFirst({
        where: eq(comments.id, input.commentId),
      });
      if (!comment) throw new TRPCError({ code: "NOT_FOUND" });

      // Unpin any existing pinned comment first
      await ctx.db
        .update(comments)
        .set({ isPinned: false })
        .where(and(eq(comments.videoId, input.videoId), eq(comments.isPinned, true)));

      // Toggle pin on target
      const [updated] = await ctx.db
        .update(comments)
        .set({ isPinned: !comment.isPinned })
        .where(eq(comments.id, input.commentId))
        .returning();

      return updated;
    }),
});