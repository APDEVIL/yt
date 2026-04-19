import { generateReactHelpers } from "@uploadthing/react";
import type { VidflowFileRouter } from "@/server/lib/uploadthing";

export const { useUploadThing, uploadFiles } =
  generateReactHelpers<VidflowFileRouter>();