import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/authentication/session-token";

const PROTECTED_PREFIXES = [
  "/explore",
  "/states",
  "/places",
  "/hotels",
  "/transport",
  "/experiences",
  "/planner",
  "/search",
  "/account",
  "/wishlist",
  "/admin",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isProtected) {
    return NextResponse.next();
  }

  const token = req.cookies.get("tgi_session")?.value;
  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const payload = await verifySessionToken(token);
  if (!payload) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Signed-up users who haven't completed Email/Phone OTP yet must verify on /
  if (!payload.verified && pathname !== "/account") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Admin dashboard pages require ADMIN role (API routes also verify server-side from DB)
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && payload.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/explore/:path*",
    "/states/:path*",
    "/places/:path*",
    "/hotels/:path*",
    "/transport/:path*",
    "/experiences/:path*",
    "/planner/:path*",
    "/search/:path*",
    "/account/:path*",
    "/wishlist/:path*",
    "/admin/:path*",
  ],
};
