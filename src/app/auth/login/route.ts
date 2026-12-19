// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import type { NextRequest } from "next/server";
import { json, readBody, withDesignState } from "@/lib/mock/route-utils";

export async function POST(request: NextRequest) {
  const body = await readBody(request);
  if (!body || typeof body.email !== "string" || typeof body.password !== "string" || !body.email || !body.password) {
    return json({ error: "Enter a valid email and password." }, 400);
  }
  return withDesignState(json({ ok: true }), "learner");
}
