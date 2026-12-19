// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import type { NextRequest } from "next/server";
import { readDesignState } from "@/lib/mock/design-state";
import { store } from "@/lib/mock/backend";
import { json, readBody, withDesignState } from "@/lib/mock/route-utils";
import { profileCreationSchema } from "@/lib/profile/profile-schema";

async function save(request: NextRequest) {
  const state = await readDesignState();
  if (state === "logged-out") return json({ error: "Sign in to continue." }, 401);
  if (state === "unconfirmed") return json({ error: "Confirm your email to continue." }, 403);
  if (state === "unavailable") return json({ error: "Profile setup is temporarily unavailable." }, 503);
  const parsed = profileCreationSchema.safeParse(await readBody(request));
  if (!parsed.success) return json({ error: "Enter valid names and an exam date, or leave the date blank." }, 400);
  store().profile = { first: parsed.data.firstName, last: parsed.data.lastName, exam: parsed.data.expectedExamDate ?? null };
  return withDesignState(json({ ok: true }), "learner");
}

export async function POST(request: NextRequest) { return save(request); }
export async function PATCH(request: NextRequest) {
  if ((await readDesignState()) === "new-user") return json({ error: "Set up your profile before editing it." }, 404);
  return save(request);
}
