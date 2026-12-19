// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import { json } from "@/lib/mock/route-utils";

export async function POST() {
  return json({ ok: true, message: "You’re on the RAD Recall waitlist." }, 202);
}
