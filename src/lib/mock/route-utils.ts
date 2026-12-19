/** DESIGN PACKAGE ONLY helpers shared by the stub route handlers. */
import { NextResponse } from "next/server";
import { DESIGN_STATE_COOKIE, type DesignState } from "./design-state";

export const STUB_NOTICE = "DESIGN PACKAGE STUB: this handler keeps the original path and response shape but performs no authentication, database, email or storage work.";

export function json(body: object, status = 200): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

export function withDesignState(response: NextResponse, state: DesignState): NextResponse {
  response.cookies.set(DESIGN_STATE_COOKIE, state, { path: "/", sameSite: "lax", httpOnly: true });
  return response;
}

export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = await request.json();
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}
