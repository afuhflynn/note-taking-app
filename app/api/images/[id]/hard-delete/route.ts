import { UTApi } from "uploadthing/server";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

const utapi = new UTApi();

/**
 * DELETE /api/images/[id]/hard-delete
 * Permanently delete an image from Uploadthing storage and the database
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required", success: false },
      { status: 401 },
    );
  }

  try {
    const { id } = await params;

    const image = await prisma.imageAsset.findFirst({
      where: { id, userId: session.user.id },
    });

    if (!image) {
      return NextResponse.json(
        { error: "Image not found", success: false },
        { status: 404 },
      );
    }

    // Delete from Uploadthing storage
    try {
      await utapi.deleteFiles(image.key);
    } catch (deleteError) {
      console.warn("[Uploadthing] Failed to delete file from storage:", deleteError);
    }

    // Permanently remove from database
    await prisma.imageAsset.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Image permanently deleted",
    });
  } catch (error) {
    console.error("Error hard-deleting image:", error);
    return NextResponse.json(
      { error: "Internal server error", success: false },
      { status: 500 },
    );
  }
}
