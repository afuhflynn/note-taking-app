import { UTApi } from "uploadthing/server";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

// Reject file names that could escape the user's image folder (path traversal)
const isSafeFileName = (fileName: string): boolean => {
  if (!fileName || fileName.includes("..") || fileName.includes("/") || fileName.includes("\\")) {
    return false;
  }
  return true;
};

const utapi = new UTApi();

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ fileName: string }> },
) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      {
        error: "Authentication required",
        success: false,
      },
      { status: 401 },
    );
  }
  try {
    const { fileName } = await params;

    if (!isSafeFileName(fileName)) {
      return NextResponse.json(
        { error: "Invalid file name", success: false },
        { status: 400 },
      );
    }

    // Look up image asset by key, scoped to the current user
    const image = await prisma.imageAsset.findFirst({
      where: {
        key: fileName,
        userId: session.user.id,
        deletedAt: null,
      },
    });

    if (!image) {
      return NextResponse.json(
        { error: "Image not found", success: false },
        { status: 404 },
      );
    }

    // Redirect to Uploadthing CDN URL for direct CDN delivery
    return NextResponse.redirect(image.url);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: "Error fetching image",
        success: false,
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ fileName: string }> },
) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      {
        error: "Authentication required",
        success: false,
      },
      { status: 401 },
    );
  }

  try {
    const { fileName } = await params;

    if (!isSafeFileName(fileName)) {
      return NextResponse.json(
        { error: "Invalid file name", success: false },
        { status: 400 },
      );
    }

    // Look up image asset by key, scoped to the current user
    const image = await prisma.imageAsset.findFirst({
      where: {
        key: fileName,
        userId: session.user.id,
      },
    });

    if (!image) {
      return NextResponse.json(
        { error: "Image not found", success: false },
        { status: 404 },
      );
    }

    // Soft-delete: set deletedAt timestamp
    await prisma.imageAsset.update({
      where: { id: image.id },
      data: { deletedAt: new Date() },
    });

    // Optionally delete from Uploadthing storage
    try {
      await utapi.deleteFiles(image.key);
    } catch (deleteError) {
      // Don't fail the request if storage deletion fails; the record is soft-deleted
      console.warn("[Uploadthing] Failed to delete file from storage:", deleteError);
    }

    return NextResponse.json(
      {
        message: "File deleted successfully.",
        success: true,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: "Error deleting image",
        success: false,
      },
      { status: 500 },
    );
  }
}
