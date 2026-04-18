import { TRPCError } from "@trpc/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import {
  notifications,
  subscriptions,
  userProfiles,
} from "@/server/db/schema";

export const subscriptionRouter = createTRPCRouter({
  // ─── Subscribe / Unsubscribe (toggle) ─────────────────────────────────────────
  toggle: protectedProcedure
    .input(z.object({ channelId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (input.channelId === ctx.session.user.id)
        throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot subscribe to yourself." });

      const existing = await ctx.db.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.subscriberId, ctx.session.user.id),
          eq(subscriptions.channelId, input.channelId),
        ),
      });

      if (existing) {
        await ctx.db
          .delete(subscriptions)
          .where(eq(subscriptions.id, existing.id));

        await ctx.db
          .update(userProfiles)
          .set({ subscriberCount: sql`${userProfiles.subscriberCount} - 1` })
          .where(eq(userProfiles.userId, input.channelId));

        return { subscribed: false };
      }

      await ctx.db.insert(subscriptions).values({
        subscriberId: ctx.session.user.id,
        channelId: input.channelId,
      });

      await ctx.db
        .update(userProfiles)
        .set({ subscriberCount: sql`${userProfiles.subscriberCount} + 1` })
        .where(eq(userProfiles.userId, input.channelId));

      // Notify channel owner
      await ctx.db.insert(notifications).values({
        recipientId: input.channelId,
        actorId: ctx.session.user.id,
        type: "new_subscriber",
        message: "subscribed to your channel",
      });

      return { subscribed: true };
    }),

  // ─── Toggle notifications for a subscription ──────────────────────────────────
  toggleNotifications: protectedProcedure
    .input(z.object({ channelId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const sub = await ctx.db.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.subscriberId, ctx.session.user.id),
          eq(subscriptions.channelId, input.channelId),
        ),
      });

      if (!sub) throw new TRPCError({ code: "NOT_FOUND", message: "Subscription not found." });

      const [updated] = await ctx.db
        .update(subscriptions)
        .set({ notificationsEnabled: !sub.notificationsEnabled })
        .where(eq(subscriptions.id, sub.id))
        .returning();

      return { notificationsEnabled: updated!.notificationsEnabled };
    }),

  // ─── My subscriptions list ────────────────────────────────────────────────────
  mine: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(50) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          subscription: subscriptions,
          channel: userProfiles,
        })
        .from(subscriptions)
        .innerJoin(
          userProfiles,
          eq(subscriptions.channelId, userProfiles.userId),
        )
        .where(eq(subscriptions.subscriberId, ctx.session.user.id))
        .orderBy(desc(subscriptions.createdAt))
        .limit(input.limit);

      return rows;
    }),

  // ─── Check subscription status ────────────────────────────────────────────────
  status: publicProcedure
    .input(z.object({ channelId: z.string() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.session) return { subscribed: false, notificationsEnabled: false };

      const sub = await ctx.db.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.subscriberId, ctx.session.user.id),
          eq(subscriptions.channelId, input.channelId),
        ),
      });

      return {
        subscribed: !!sub,
        notificationsEnabled: sub?.notificationsEnabled ?? false,
      };
    }),

  // ─── Subscriber count for a channel ──────────────────────────────────────────
  count: publicProcedure
    .input(z.object({ channelId: z.string() }))
    .query(async ({ ctx, input }) => {
      const profile = await ctx.db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, input.channelId),
        columns: { subscriberCount: true },
      });
      return { count: profile?.subscriberCount ?? 0 };
    }),
});