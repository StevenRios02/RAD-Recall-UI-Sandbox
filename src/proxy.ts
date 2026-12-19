import { NextResponse, type NextRequest } from "next/server";

/**
 * DESIGN PACKAGE ONLY: no session refresh and no provider calls.
 * Only the original cache headers for the dashboard paths are preserved.
 */
const dashboardResponsePaths = new Set([
  "/dashboard",
  "/dashboard.rsc",
  "/dashboard.segments/_tree.segment.rsc",
  "/dashboard.segments/_full.segment.rsc",
  "/dashboard.segments/dashboard/__PAGE__.segment.rsc",
]);

export async function proxy(request: NextRequest) {
  const response = NextResponse.next();
  if (dashboardResponsePaths.has(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
