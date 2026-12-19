// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import { json, withDesignState } from "@/lib/mock/route-utils";

export async function POST() {
  return withDesignState(json({ ok: true }), "logged-out");
}
