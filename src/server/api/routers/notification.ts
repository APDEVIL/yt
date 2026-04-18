import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
} from "@/server/api/trpc";
import { notifications, userProfiles } from "@/server/db/schema";

export const notificationRouter = createTRPCRouter({
  // ─── List notifications (paginated) ──────────────────────────────────────────
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(20),
        cursor: z.string().uuid().optional(),
        unreadOnly: z.boolean().default(false),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor, unreadOnly } = input;

      const rows = await ctx.db.query.notifications.findMany({
        where: and(
          eq(notifications.recipientId, ctx.session.user.id),
          unreadOnly ? eq(notifications.isRead, false) : undefined,
          cursor
            ? sql`${notifications.createdAt} < (SELECT created_at FROM notifications WHERE id = ${cursor})`
            : undefined,
        ),
        orderBy: [desc(notifications.createdAt)],
        limit: limit + 1,
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, limit) : rows;

      // Attach actor profile for display
      const enriched = await Promise.all(
        items.map(async (n) => {
          let actor = null;
          if (n.actorId) {
            actor = await ctx.db.query.userProfiles.findFirst({
              where: eq(userProfiles.userId, n.actorId),
              columns: { handle: true, displayName: true, avatarUrl: true },
            });
          }
          return { ...n, actor };
        }),
      );

      return {
        items: enriched,
        nextCursor: hasMore ? items[items.length - 1]?.id : undefined,
      };
    }),

  // ─── Unread count (for bell badge) ───────────────────────────────────────────
  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    const result = await ctx.db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(notifications)
      .where(
        and(
          eq(notifications.recipientId, ctx.session.user.id),
          eq(notifications.isRead, false),
        ),
      );

    return { count: result[0]?.count ?? 0 };
  }),

  // ─── Mark one as read ─────────────────────────────────────────────────────────
  markRead: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(notifications)
        .set({ isRead: true })
        .where(
          and(
            eq(notifications.id, input.id),
            eq(notifications.recipientId, ctx.session.user.id),
          ),
        );
      return { success: true };
    }),

  // ─── Mark all as read ────────────────────────────────────────────────────────
  markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.recipientId, ctx.session.user.id),
          eq(notifications.isRead, false),
        ),
      );
    return { success: true };
  }),

  // ─── Delete one notification ──────────────────────────────────────────────────
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(notifications)
        .where(
          and(
            eq(notifications.id, input.id),
            eq(notifications.recipientId, ctx.session.user.id),
          ),
        );
      return { success: true };
    }),

  // ─── Clear all notifications ──────────────────────────────────────────────────
  clearAll: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .delete(notifications)
      .where(eq(notifications.recipientId, ctx.session.user.id));
    return { success: true };
  }),
});