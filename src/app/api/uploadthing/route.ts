import { vidflowFileRouter } from "@/server/lib/uploadthing";
import { createRouteHandler } from "uploadthing/next";

export const { GET, POST } = createRouteHandler({
  router: vidflowFileRouter,
});