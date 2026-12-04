import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/*
 * Fast check only: no session cookie → send to the right sign-in page.
 * The real session (and admin role) check happens in the pages themselves.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdmin = pathname.startsWith("/admin");
  if (pathname === "/admin/sign-in" || getSessionCookie(request)) return NextResponse.next();

  const url = new URL(isAdmin ? "/admin/sign-in" : "/sign-in", request.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/account/:path*", "/admin/:path*"] };
