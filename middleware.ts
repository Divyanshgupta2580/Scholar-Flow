import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySession } from "@/lib/session";

const protectedPaths = [
  "/dashboard",
  "/documents",
  "/chat",
  "/summaries",
  "/quizzes",
  "/flashcards",
  "/analytics",
  "/settings",
  "/api/documents",
  "/api/conversations",
  "/api/chat",
  "/api/summaries",
  "/api/quizzes",
  "/api/flashcards",
  "/api/analytics",
  "/api/dashboard",
  "/api/user",
];
const authPaths = ["/login", "/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = protectedPaths.some((path) => pathname.startsWith(path));
  const isAuthPath = authPaths.some((path) => pathname === path);

  const token = request.cookies.get("session")?.value;

  if (isProtected) {
    if (!token) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const session = await verifySession(token);
    if (!session) {
      if (pathname.startsWith("/api/")) {
        const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        res.cookies.delete("session");
        return res;
      }
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete("session");
      return response;
    }

    const response = NextResponse.next();
    response.headers.set("x-user-id", session.userId);
    response.headers.set("x-user-email", session.email);
    return response;
  }

  if (isAuthPath && token) {
    const session = await verifySession(token);
    if (session) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/documents/:path*",
    "/chat/:path*",
    "/summaries/:path*",
    "/quizzes/:path*",
    "/flashcards/:path*",
    "/analytics/:path*",
    "/settings/:path*",
    "/api/documents/:path*",
    "/api/conversations/:path*",
    "/api/chat/:path*",
    "/api/summaries/:path*",
    "/api/quizzes/:path*",
    "/api/flashcards/:path*",
    "/api/analytics/:path*",
    "/api/dashboard/:path*",
    "/api/user/:path*",
    "/login",
    "/register",
  ],
};
