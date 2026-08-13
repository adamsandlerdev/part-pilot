import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const { pathname } = req.nextUrl;
        // Public paths
        const publicPaths = ["/login", "/signup", "/invite"];
        if (publicPaths.some((p) => pathname.startsWith(p))) return true;
        if (pathname.startsWith("/api/auth")) return true;
        if (pathname.startsWith("/api/invitations")) return true;
        // All other paths require a valid token
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
