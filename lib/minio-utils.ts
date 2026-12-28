/**
 * @deprecated MinIO has been replaced by Uploadthing.
 * This file is kept temporarily for backward compatibility but will be removed.
 * Use the Uploadthing client (uploadthing/client) and server SDK (uploadthing/server) instead.
 */

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function ensureBucket(_bucketName: string): Promise<boolean> {
  console.warn(
    "[DEPRECATED] ensureBucket is no longer used — MinIO has been replaced by Uploadthing.",
  );
  return false;
}
