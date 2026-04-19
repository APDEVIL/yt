import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const videoStatusEnum = pgEnum("video_status", [
  "processing",
  "published",
  "draft",
  "private",
]);

export const videoTypeEnum = pgEnum("video_type", ["long", "short"]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "new_video",
  "new_comment",
  "new_reply",
  "new_subscriber",
  "video_liked",
]);

// ─── Users & Auth ─────────────────────────────────────────────────────────────
// better-auth manages: user, session, account, verification tables.

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  username: text("username").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

// This extends the user with channel/profile data.
export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().unique(), // FK → better-auth user.id
  handle: varchar("handle", { length: 64 }).notNull().unique(),
  displayName: varchar("display_name", { length: 128 }),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  bannerUrl: text("banner_url"),
  subscriberCount: integer("subscriber_count").notNull().default(0),
  totalViews: integer("total_views").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

// ─── Videos ───────────────────────────────────────────────────────────────────

export const videos = pgTable(
  "videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(), // FK → better-auth user.id
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    videoUrl: text("video_url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    type: videoTypeEnum("type").notNull().default("long"),
    status: videoStatusEnum("status").notNull().default("processing"),
    duration: integer("duration"), // seconds
    viewCount: integer("view_count").notNull().default(0),
    likeCount: integer("like_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    tags: text("tags").array().default(sql`'{}'::text[]`),
    categoryId: uuid("category_id"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    userIdx: index("videos_user_idx").on(t.userId),
    statusIdx: index("videos_status_idx").on(t.status),
    typeIdx: index("videos_type_idx").on(t.type),
    publishedIdx: index("videos_published_idx").on(t.publishedAt),
  }),
);

// ─── Comments ─────────────────────────────────────────────────────────────────

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id").notNull(),
    userId: text("user_id").notNull(),
    parentId: uuid("parent_id"), // null = top-level, uuid = reply
    body: text("body").notNull(),
    likeCount: integer("like_count").notNull().default(0),
    replyCount: integer("reply_count").notNull().default(0),
    isPinned: boolean("is_pinned").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    videoIdx: index("comments_video_idx").on(t.videoId),
    userIdx: index("comments_user_idx").on(t.userId),
    parentIdx: index("comments_parent_idx").on(t.parentId),
  }),
);

// ─── Likes ────────────────────────────────────────────────────────────────────
// Unified table for video likes AND comment likes

export const likes = pgTable(
  "likes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    videoId: uuid("video_id"), // one of these two must be set
    commentId: uuid("comment_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    userVideoIdx: index("likes_user_video_idx").on(t.userId, t.videoId),
    userCommentIdx: index("likes_user_comment_idx").on(t.userId, t.commentId),
  }),
);

// ─── Subscriptions ────────────────────────────────────────────────────────────

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subscriberId: text("subscriber_id").notNull(), // the user who subscribes
    channelId: text("channel_id").notNull(), // the channel being subscribed to
    notificationsEnabled: boolean("notifications_enabled")
      .notNull()
      .default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    subChannelIdx: index("subs_subscriber_channel_idx").on(
      t.subscriberId,
      t.channelId,
    ),
    channelIdx: index("subs_channel_idx").on(t.channelId),
  }),
);

// ─── Playlists ────────────────────────────────────────────────────────────────

export const playlists = pgTable(
  "playlists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    isPublic: boolean("is_public").notNull().default(true),
    thumbnailUrl: text("thumbnail_url"), // auto-set to first video thumb
    videoCount: integer("video_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    userIdx: index("playlists_user_idx").on(t.userId),
  }),
);

export const playlistVideos = pgTable(
  "playlist_videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    playlistId: uuid("playlist_id").notNull(),
    videoId: uuid("video_id").notNull(),
    position: integer("position").notNull().default(0), // for manual ordering
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    playlistIdx: index("playlist_videos_playlist_idx").on(t.playlistId),
    positionIdx: index("playlist_videos_position_idx").on(
      t.playlistId,
      t.position,
    ),
  }),
);

// ─── Watch History ────────────────────────────────────────────────────────────

export const watchHistory = pgTable(
  "watch_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    videoId: uuid("video_id").notNull(),
    watchedSeconds: integer("watched_seconds").notNull().default(0), // resume position
    completed: boolean("completed").notNull().default(false),
    watchedAt: timestamp("watched_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    userIdx: index("watch_history_user_idx").on(t.userId),
    userVideoIdx: index("watch_history_user_video_idx").on(
      t.userId,
      t.videoId,
    ),
  }),
);

// ─── Notifications ────────────────────────────────────────────────────────────

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipientId: text("recipient_id").notNull(), // the user receiving it
    actorId: text("actor_id"), // the user who triggered it (nullable for system notifs)
    type: notificationTypeEnum("type").notNull(),
    videoId: uuid("video_id"),
    commentId: uuid("comment_id"),
    message: text("message").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    recipientIdx: index("notifs_recipient_idx").on(t.recipientId),
    unreadIdx: index("notifs_unread_idx").on(t.recipientId, t.isRead),
  }),
);

// ─── Categories ───────────────────────────────────────────────────────────────

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const userProfileRelations = relations(userProfiles, ({ many }) => ({
  videos: many(videos),
  playlists: many(playlists),
  subscriptions: many(subscriptions),
  notifications: many(notifications),
}));

export const videoRelations = relations(videos, ({ many, one }) => ({
  comments: many(comments),
  likes: many(likes),
  playlistVideos: many(playlistVideos),
  watchHistory: many(watchHistory),
  category: one(categories, {
    fields: [videos.categoryId],
    references: [categories.id],
  }),
}));

export const commentRelations = relations(comments, ({ one, many }) => ({
  video: one(videos, { fields: [comments.videoId], references: [videos.id] }),
  replies: many(comments),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: "comment_replies",
  }),
  likes: many(likes),
}));

export const playlistRelations = relations(playlists, ({ many }) => ({
  playlistVideos: many(playlistVideos),
}));

export const playlistVideoRelations = relations(playlistVideos, ({ one }) => ({
  playlist: one(playlists, {
    fields: [playlistVideos.playlistId],
    references: [playlists.id],
  }),
  video: one(videos, {
    fields: [playlistVideos.videoId],
    references: [videos.id],
  }),
}));

export const subscriptionRelations = relations(subscriptions, ({ one }) => ({
  channel: one(userProfiles, {
    fields: [subscriptions.channelId],
    references: [userProfiles.userId],
  }),
}));

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserProfile = typeof userProfiles.$inferSelect;
export type NewUserProfile = typeof userProfiles.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
export type Like = typeof likes.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type Playlist = typeof playlists.$inferSelect;
export type PlaylistVideo = typeof playlistVideos.$inferSelect;
export type WatchHistory = typeof watchHistory.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Category = typeof categories.$inferSelect;