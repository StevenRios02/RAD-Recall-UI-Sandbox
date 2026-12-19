// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import { json } from "@/lib/mock/route-utils";

export async function POST() {
  return json({ ok: true, message: "If an unconfirmed account exists for that email, a new confirmation link has been sent." }, 200);
}
