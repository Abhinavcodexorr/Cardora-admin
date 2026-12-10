import { NextResponse, type NextRequest } from "next/server";
import { REFRESH_COOKIE } from "@/lib/cookie-names";

/** Keeps signed-out visitors on /login. The backend still checks every API call itself. */
export function proxy(request: NextRequest) {
  const signedIn = request.cookies.has(REFRESH_COOKIE);
  const onLogin = request.nextUrl.pathname === "/login";

  if (!signedIn && !onLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (signedIn && onLogin)
    return NextResponse.redirect(new URL("/dashboard", request.url));
  return NextResponse.next();
}

export const config = {
  // Everything except the API routes, Next internals and static assets.
  matcher: [
    "/((?!api|_next/static|_next/image|brand|favicon.ico|icon.png|apple-icon.png).*)",
  ],
};
