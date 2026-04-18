import { TRPCError } from "@trpc/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import {
  playlistVideos,
  playlists,
  userProfiles,
  videos,
} from "@/server/db/schema";

export const playlistRouter = createTRPCRouter({
  // ─── Create playlist ──────────────────────────────────────────────────────────
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        isPublic: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [playlist] = await ctx.db
        .insert(playlists)
        .values({ ...input, userId: ctx.session.user.id })
        .returning();
      return playlist;
    }),

  // ─── Update playlist ──────────────────────────────────────────────────────────
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        isPublic: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const playlist = await ctx.db.query.playlists.findFirst({
        where: eq(playlists.id, id),
      });

      if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });
      if (playlist.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      const [updated] = await ctx.db
        .update(playlists)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(playlists.id, id))
        .returning();

      return updated;
    }),

  // ─── Delete playlist ──────────────────────────────────────────────────────────
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const playlist = await ctx.db.query.playlists.findFirst({
        where: eq(playlists.id, input.id),
      });

      if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });
      if (playlist.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      await ctx.db
        .delete(playlistVideos)
        .where(eq(playlistVideos.playlistId, input.id));
      await ctx.db.delete(playlists).where(eq(playlists.id, input.id));

      return { success: true };
    }),

  // ─── Add video to playlist ────────────────────────────────────────────────────
  addVideo: protectedProcedure
    .input(
      z.object({
        playlistId: z.string().uuid(),
        videoId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const playlist = await ctx.db.query.playlists.findFirst({
        where: eq(playlists.id, input.playlistId),
      });

      if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });
      if (playlist.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      // Prevent duplicates
      const already = await ctx.db.query.playlistVideos.findFirst({
        where: and(
          eq(playlistVideos.playlistId, input.playlistId),
          eq(playlistVideos.videoId, input.videoId),
        ),
      });
      if (already)
        throw new TRPCError({ code: "CONFLICT", message: "Video already in playlist." });

      // Get max position
      const maxPos = await ctx.db
        .select({ max: sql<number>`MAX(position)` })
        .from(playlistVideos)
        .where(eq(playlistVideos.playlistId, input.playlistId));

      const position = (maxPos[0]?.max ?? -1) + 1;

      const [entry] = await ctx.db
        .insert(playlistVideos)
        .values({ playlistId: input.playlistId, videoId: input.videoId, position })
        .returning();

      // Update playlist thumbnail to first video if not set
      if (!playlist.thumbnailUrl) {
        const video = await ctx.db.query.videos.findFirst({
          where: eq(videos.id, input.videoId),
          columns: { thumbnailUrl: true },
        });
        if (video?.thumbnailUrl) {
          await ctx.db
            .update(playlists)
            .set({ thumbnailUrl: video.thumbnailUrl })
            .where(eq(playlists.id, input.playlistId));
        }
      }

      await ctx.db
        .update(playlists)
        .set({
          videoCount: sql`${playlists.videoCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(playlists.id, input.playlistId));

      return entry;
    }),

  // ─── Remove video from playlist ───────────────────────────────────────────────
  removeVideo: protectedProcedure
    .input(
      z.object({
        playlistId: z.string().uuid(),
        videoId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const playlist = await ctx.db.query.playlists.findFirst({
        where: eq(playlists.id, input.playlistId),
      });

      if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });
      if (playlist.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      await ctx.db
        .delete(playlistVideos)
        .where(
          and(
            eq(playlistVideos.playlistId, input.playlistId),
            eq(playlistVideos.videoId, input.videoId),
          ),
        );

      await ctx.db
        .update(playlists)
        .set({
          videoCount: sql`GREATEST(${playlists.videoCount} - 1, 0)`,
          updatedAt: new Date(),
        })
        .where(eq(playlists.id, input.playlistId));

      return { success: true };
    }),

  // ─── Reorder videos in playlist ───────────────────────────────────────────────
  reorder: protectedProcedure
    .input(
      z.object({
        playlistId: z.string().uuid(),
        // array of { videoId, position } in desired order
        order: z.array(z.object({ videoId: z.string().uuid(), position: z.number().int().min(0) })),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const playlist = await ctx.db.query.playlists.findFirst({
        where: eq(playlists.id, input.playlistId),
      });

      if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });
      if (playlist.userId !== ctx.session.user.id)
        throw new TRPCError({ code: "FORBIDDEN" });

      await Promise.all(
        input.order.map(({ videoId, position }) =>
          ctx.db
            .update(playlistVideos)
            .set({ position })
            .where(
              and(
                eq(playlistVideos.playlistId, input.playlistId),
                eq(playlistVideos.videoId, videoId),
              ),
            ),
        ),
      );

      return { success: true };
    }),

  // ─── Get playlist with videos ─────────────────────────────────────────────────
  byId: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const playlist = await ctx.db.query.playlists.findFirst({
        where: eq(playlists.id, input.id),
      });

      if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });

      // Private playlists: owner only
      if (!playlist.isPublic) {
        if (!ctx.session || ctx.session.user.id !== playlist.userId)
          throw new TRPCError({ code: "FORBIDDEN" });
      }

      const items = await ctx.db
        .select({ playlistVideo: playlistVideos, video: videos })
        .from(playlistVideos)
        .innerJoin(videos, eq(playlistVideos.videoId, videos.id))
        .where(eq(playlistVideos.playlistId, input.id))
        .orderBy(asc(playlistVideos.position));

      const owner = await ctx.db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, playlist.userId),
        columns: { handle: true, displayName: true, avatarUrl: true },
      });

      return { ...playlist, items, owner };
    }),

  // ─── My playlists ─────────────────────────────────────────────────────────────
  mine: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.playlists.findMany({
      where: eq(playlists.userId, ctx.session.user.id),
      orderBy: (p, { desc }) => [desc(p.updatedAt)],
    });
  }),

  // ─── Channel's public playlists ───────────────────────────────────────────────
  byChannel: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.playlists.findMany({
        where: and(
          eq(playlists.userId, input.userId),
          eq(playlists.isPublic, true),
        ),
        orderBy: (p, { desc }) => [desc(p.updatedAt)],
      });
    }),
});