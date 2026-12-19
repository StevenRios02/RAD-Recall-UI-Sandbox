// DESIGN PACKAGE ONLY (not a RAD Recall route). Sets the preview-state cookie and redirects.
import { NextResponse, type NextRequest } from "next/server";
import { parseDesignState } from "@/lib/mock/design-state";
import { withDesignState } from "@/lib/mock/route-utils";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const state = parseDesignState(searchParams.get("state"));
  const to = searchParams.get("to") ?? "/design-states";
  const safeTo = to.startsWith("/") && !to.startsWith("//") ? to : "/design-states";
  return withDesignState(NextResponse.redirect(new URL(safeTo, origin), { status: 303 }), state);
}
