import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { compare, hash } from "bcryptjs";
import { z } from "zod";

const changePasswordSchema = z.object({
  currentPassword: z
    .string({ message: "Current password is required" })
    .min(1),
  newPassword: z
    .string({ message: "New password is required" })
    .min(8, { message: "New password must be at least 8 characters" })
    .max(20, { message: "New password must not exceed 20 characters" }),
});

// POST /api/user/password - Change user password
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required", success: false },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    const validated = changePasswordSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid password data",
          success: false,
          details: validated.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { currentPassword, newPassword } = validated.data;

    // Find the user's account record with password
    const account = await prisma.account.findFirst({
      where: {
        userId: session.user.id,
        providerId: "email",
      },
    });

    if (!account || !account.password) {
      return NextResponse.json(
        {
          error: "No password account found for this user",
          success: false,
        },
        { status: 404 },
      );
    }

    // Verify current password
    const isValid = await compare(currentPassword, account.password);
    if (!isValid) {
      return NextResponse.json(
        { error: "Current password is incorrect", success: false },
        { status: 400 },
      );
    }

    // Hash new password
    const pwdHash = await hash(newPassword, 10);

    // Update password
    await prisma.account.update({
      where: { id: account.id },
      data: { password: pwdHash },
    });

    return NextResponse.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Error changing password:", error);
    return NextResponse.json(
      {
        error: (error as Error).message || "Failed to change password",
        success: false,
      },
      { status: 500 },
    );
  }
}
