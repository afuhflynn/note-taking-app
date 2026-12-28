import { createUploadthing } from "uploadthing/next";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

const f = createUploadthing();

const authMiddleware = async () => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) throw new Error("Unauthorized");

  return { userId: session.user.id };
};

export const ourFileRouter = {
  imageUploader: f({
    image: {
      maxFileSize: "4MB",
      maxFileCount: 5,
    },
  })
    .middleware(authMiddleware)
    .onUploadComplete(async ({ metadata, file }) => {
      // Store image metadata in the database
      const imageAsset = await prisma.imageAsset.create({
        data: {
          url: file.ufsUrl,
          key: file.key,
          noteId: null,
          userId: metadata.userId,
          mimeType: file.type,
          size: file.size,
          uploadedAt: new Date(),
          deletedAt: null,
        },
      });

      return { uploadedBy: metadata.userId, imageAssetId: imageAsset.id };
    }),
};

export type OurFileRouter = typeof ourFileRouter;
