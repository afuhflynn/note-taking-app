/**
 * @deprecated This route has been replaced by Uploadthing (app/api/uploadthing/route.ts).
 * MinIO is no longer used. This endpoint is kept temporarily for backward compatibility
 * but will be removed in a future release.
 */

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required", success: false },
      { status: 401 },
    );
  }

  return NextResponse.json(
    {
      error: "Deprecated: Use /api/uploadthing instead",
      success: false,
    },
    { status: 410 },
  );
}
