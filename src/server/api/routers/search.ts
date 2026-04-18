import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { userProfiles, videos } from "@/server/db/schema";

export const searchRouter = createTRPCRouter({
  // ─── Main search — videos + channels ─────────────────────────────────────────
  all: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(200),
        type: z.enum(["all", "video", "short", "channel"]).default("all"),
        sort: z.enum(["relevance", "newest", "views"]).default("relevance"),
        limit: z.number().int().min(1).max(50).default(20),
        cursor: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { query, type, sort, limit } = input;
      const term = `%${query}%`;

      const results: {
        videos: (typeof videos.$inferSelect)[];
        channels: (typeof userProfiles.$inferSelect)[];
      } = { videos: [], channels: [] };

      // Videos
      if (type === "all" || type === "video" || type === "short") {
        const videoType = type === "short" ? "short" : type === "video" ? "long" : undefined;

        const orderBy =
          sort === "newest"
            ? [desc(videos.publishedAt)]
            : sort === "views"
              ? [desc(videos.viewCount)]
              : [
                  // Relevance: title match weighted higher than description
                  sql`CASE WHEN ${videos.title} ILIKE ${`%${query}%`} THEN 1 ELSE 2 END`,
                  desc(videos.viewCount),
                ];

        results.videos = await ctx.db.query.videos.findMany({
          where: and(
            eq(videos.status, "published"),
            videoType ? eq(videos.type, videoType) : undefined,
            or(
              ilike(videos.title, term),
              ilike(videos.description, term),
              sql`EXISTS (SELECT 1 FROM unnest(${videos.tags}) tag WHERE tag ILIKE ${term})`,
            ),
          ),
          orderBy,
          limit,
        });
      }

      // Channels
      if (type === "all" || type === "channel") {
        results.channels = await ctx.db.query.userProfiles.findMany({
          where: or(
            ilike(userProfiles.handle, term),
            ilike(userProfiles.displayName, term),
            ilike(userProfiles.bio, term),
          ),
          orderBy: [desc(userProfiles.subscriberCount)],
          limit: type === "channel" ? limit : 5,
        });
      }

      return results;
    }),

  // ─── Autocomplete suggestions (fast, titles only) ─────────────────────────────
  suggestions: publicProcedure
    .input(z.object({ query: z.string().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const term = `${input.query}%`;

      const videoSuggestions = await ctx.db
        .select({ title: videos.title })
        .from(videos)
        .where(and(eq(videos.status, "published"), ilike(videos.title, term)))
        .orderBy(desc(videos.viewCount))
        .limit(5);

      const channelSuggestions = await ctx.db
        .select({ handle: userProfiles.handle, displayName: userProfiles.displayName })
        .from(userProfiles)
        .where(
          or(
            ilike(userProfiles.handle, term),
            ilike(userProfiles.displayName, term),
          ),
        )
        .limit(3);

      return {
        videos: videoSuggestions.map((v) => v.title),
        channels: channelSuggestions,
      };
    }),

  // ─── Tag search ───────────────────────────────────────────────────────────────
  byTag: publicProcedure
    .input(
      z.object({
        tag: z.string().min(1),
        limit: z.number().int().min(1).max(50).default(20),
        cursor: z.string().uuid().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { tag, limit } = input;

      const results = await ctx.db.query.videos.findMany({
        where: and(
          eq(videos.status, "published"),
          sql`${tag.toLowerCase()} = ANY(${videos.tags})`,
        ),
        orderBy: [desc(videos.viewCount)],
        limit: limit + 1,
      });

      const hasMore = results.length > limit;
      const items = hasMore ? results.slice(0, limit) : results;

      return {
        items,
        nextCursor: hasMore ? items[items.length - 1]?.id : undefined,
      };
    }),
});