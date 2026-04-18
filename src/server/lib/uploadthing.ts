import { getSession } from "@/server/better-auth/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

const f = createUploadthing();

// ─── Auth helper ──────────────────────────────────────────────────────────────

const authedUser = async () => {
  const session = await getSession();
  if (!session?.user) throw new UploadThingError("Unauthorized");
  return { userId: session.user.id };
};

// ─── File Router ──────────────────────────────────────────────────────────────

export const vidflowFileRouter = {
  /**
   * Long-form video upload
   * Max 2GB — UploadThing free tier supports up to 2GB per file
   */
  videoUploader: f({ video: { maxFileSize: "2GB", maxFileCount: 1 } })
    .middleware(async () => authedUser())
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("[UploadThing] video uploaded by", metadata.userId, file.url);
      return { uploadedBy: metadata.userId, url: file.url };
    }),

  /**
   * Short-form video upload
   * Max 256MB, stricter — shorts should be compact
   */
  shortUploader: f({ video: { maxFileSize: "256MB", maxFileCount: 1 } })
    .middleware(async () => authedUser())
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("[UploadThing] short uploaded by", metadata.userId, file.url);
      return { uploadedBy: metadata.userId, url: file.url };
    }),

  /**
   * Thumbnail upload — images only
   */
  thumbnailUploader: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => authedUser())
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.userId, url: file.url };
    }),

  /**
   * Avatar / channel banner upload
   */
  avatarUploader: f({ image: { maxFileSize: "2MB", maxFileCount: 1 } })
    .middleware(async () => authedUser())
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.userId, url: file.url };
    }),

  bannerUploader: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => authedUser())
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.userId, url: file.url };
    }),
} satisfies FileRouter;

export type VidflowFileRouter = typeof vidflowFileRouter;