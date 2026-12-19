// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import { json } from "@/lib/mock/route-utils";

// The Intake Diagnostic is deferred in the source application and has no preview here.
export async function POST() {
  return json({ error: "Intake is unavailable for this account." }, 403);
}
