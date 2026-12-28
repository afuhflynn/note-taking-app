import { NextRequest, NextResponse } from "next/server";

function hasSessionCookie(request: NextRequest) {
  // better-auth default cookie names (with/without __Secure- prefix)
  return (
    request.cookies.has("better-auth.session_token") ||
    request.cookies.has("__Secure-better-auth.session_token")
  );
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const sessionCookie = hasSessionCookie(request);

  const protectedRoutes = ["/notes", "/profile", "/settings", "/chat"];
  const isProtected = protectedRoutes.some((item) => url.pathname.startsWith(item));

  // Protect app routes
  if (!sessionCookie && isProtected) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  // Redirect signed-in users away from sign-in page
  if (sessionCookie && (url.pathname === "/sign-in" || url.pathname === "/sign-up")) {
    return NextResponse.redirect(new URL("/notes", request.url));
  }

  if (sessionCookie && url.pathname === "/") {
    return NextResponse.redirect(new URL("/notes", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
