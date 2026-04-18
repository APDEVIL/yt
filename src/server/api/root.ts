import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { commentRouter } from "./routers/comment";
import { notificationRouter } from "./routers/notification";
import { playlistRouter } from "./routers/playlist";
import { searchRouter } from "./routers/search";
import { shortsRouter } from "./routers/shorts";
import { subscriptionRouter } from "./routers/subscription";
import { userRouter } from "./routers/user";
import { videoRouter } from "./routers/video";

export const appRouter = createTRPCRouter({
  video: videoRouter,
  shorts: shortsRouter,
  user: userRouter,
  comment: commentRouter,
  subscription: subscriptionRouter,
  playlist: playlistRouter,
  search: searchRouter,
  notification: notificationRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);