import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateSettingsSchema = z.object({
  prefersTheme: z.enum(["SYSTEM", "LIGHT", "DARK"]).optional(),
  prefersFont: z.enum(["SANS_SERIF", "SERIF", "MONO_SPACE"]).optional(),
});

// PATCH /api/user/settings - Update user theme/font preferences
export async function PATCH(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required", success: false },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    const validated = updateSettingsSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid settings",
          success: false,
          details: validated.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { prefersTheme, prefersFont } = validated.data;

    // Upsert user settings
    const userSetting = await prisma.userSetting.upsert({
      where: { userId: session.user.id },
      update: {
        ...(prefersTheme !== undefined && { prefersTheme }),
        ...(prefersFont !== undefined && { prefersFont }),
      },
      create: {
        userId: session.user.id,
        prefersTheme: prefersTheme ?? "SYSTEM",
        prefersFont: prefersFont ?? "SANS_SERIF",
      },
    });

    return NextResponse.json({
      userSetting,
      success: true,
    });
  } catch (error) {
    console.error("Error updating user settings:", error);
    return NextResponse.json(
      {
        error: (error as Error).message || "Failed to update settings",
        success: false,
      },
      { status: 500 },
    );
  }
}

// GET /api/user/settings - Fetch user theme/font preferences
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required", success: false },
      { status: 401 },
    );
  }

  try {
    const userSetting = await prisma.userSetting.findUnique({
      where: { userId: session.user.id },
    });

    return NextResponse.json({
      userSetting: userSetting || {
        prefersTheme: "SYSTEM",
        prefersFont: "SANS_SERIF",
      },
      success: true,
    });
  } catch (error) {
    console.error("Error fetching user settings:", error);
    return NextResponse.json(
      {
        error: (error as Error).message || "Failed to fetch settings",
        success: false,
      },
      { status: 500 },
    );
  }
}
