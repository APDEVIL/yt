import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import { subscriptions, userProfiles } from "@/server/db/schema";

export const userRouter = createTRPCRouter({
  // ─── Ensure profile exists (call after first login) ──────────────────────────
  ensureProfile: protectedProcedure.mutation(async ({ ctx }) => {
    const existing = await ctx.db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, ctx.session.user.id),
    });
    if (existing) return existing;

    // Auto-generate a handle from the user's name/email
    const base = (ctx.session.user.name ?? ctx.session.user.email ?? "user")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 24);
    const handle = `${base}_${Math.random().toString(36).slice(2, 7)}`;

    const [profile] = await ctx.db
      .insert(userProfiles)
      .values({
        userId: ctx.session.user.id,
        handle,
        displayName: ctx.session.user.name ?? handle,
        avatarUrl: ctx.session.user.image ?? undefined,
      })
      .returning();

    return profile;
  }),

  // ─── My profile ──────────────────────────────────────────────────────────────
  me: protectedProcedure.query(async ({ ctx }) => {
    const profile = await ctx.db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, ctx.session.user.id),
    });
    if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found. Call ensureProfile first." });
    return profile;
  }),

  // ─── Public channel page ─────────────────────────────────────────────────────
  channel: publicProcedure
    .input(z.object({ handle: z.string() }))
    .query(async ({ ctx, input }) => {
      const profile = await ctx.db.query.userProfiles.findFirst({
        where: eq(userProfiles.handle, input.handle),
      });
      if (!profile) throw new TRPCError({ code: "NOT_FOUND" });

      // Check if viewer is subscribed
      let isSubscribed = false;
      if (ctx.session) {
        const sub = await ctx.db.query.subscriptions.findFirst({
          where:
            eq(subscriptions.subscriberId, ctx.session.user.id) &&
            eq(subscriptions.channelId, profile.userId),
        });
        isSubscribed = !!sub;
      }

      return { ...profile, isSubscribed };
    }),

  // ─── Update profile ──────────────────────────────────────────────────────────
  update: protectedProcedure
    .input(
      z.object({
        displayName: z.string().min(1).max(128).optional(),
        bio: z.string().max(1000).optional(),
        avatarUrl: z.string().url().optional(),
        bannerUrl: z.string().url().optional(),
        handle: z
          .string()
          .min(3)
          .max(64)
          .regex(/^[a-z0-9_]+$/, "Handle must be lowercase letters, numbers, and underscores only")
          .optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Check handle uniqueness
      if (input.handle) {
        const taken = await ctx.db.query.userProfiles.findFirst({
          where: eq(userProfiles.handle, input.handle),
        });
        if (taken && taken.userId !== ctx.session.user.id) {
          throw new TRPCError({ code: "CONFLICT", message: "Handle already taken." });
        }
      }

      const [updated] = await ctx.db
        .update(userProfiles)
        .set({ ...input, updatedAt: new Date() })
        .where(eq(userProfiles.userId, ctx.session.user.id))
        .returning();

      return updated;
    }),

  // ─── Search channels ─────────────────────────────────────────────────────────
  search: publicProcedure
    .input(z.object({ query: z.string().min(1), limit: z.number().int().min(1).max(20).default(10) }))
    .query(async ({ ctx, input }) => {
      const { ilike } = await import("drizzle-orm");
      return ctx.db.query.userProfiles.findMany({
        where: ilike(userProfiles.handle, `%${input.query}%`),
        limit: input.limit,
      });
    }),
});