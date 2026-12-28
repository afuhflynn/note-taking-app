import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/images/[id]/restore
 * Restore a soft-deleted image (unset deletedAt)
 */
export async function POST(
  _req: Request,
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

    if (!image.deletedAt) {
      return NextResponse.json(
        { error: "Image is not deleted", success: false },
        { status: 400 },
      );
    }

    const restored = await prisma.imageAsset.update({
      where: { id },
      data: { deletedAt: null },
    });

    return NextResponse.json({
      success: true,
      image: restored,
      message: "Image restored successfully",
    });
  } catch (error) {
    console.error("Error restoring image:", error);
    return NextResponse.json(
      { error: "Internal server error", success: false },
      { status: 500 },
    );
  }
}
