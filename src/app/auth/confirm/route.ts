// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import { NextResponse, type NextRequest } from "next/server";
import { authResultLocation, authResultStates, type AuthResultState } from "@/lib/auth/auth-result";
import { withDesignState } from "@/lib/mock/route-utils";

// Preview helper: add ?state=confirmation-error (or another auth-result state) to see the error screens.
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const requested = searchParams.get("state");
  if (requested && authResultStates.includes(requested as AuthResultState)) {
    return NextResponse.redirect(authResultLocation(origin, requested as AuthResultState), { status: 303 });
  }
  return withDesignState(NextResponse.redirect(new URL("/dashboard", origin), { status: 303 }), "learner");
}
