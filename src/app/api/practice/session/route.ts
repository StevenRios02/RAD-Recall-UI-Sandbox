// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorizeMockExamAccess } from "@/lib/mock-exams/access";
import { activeAssessmentSchema } from "@/lib/assessments/active-assessment";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { quickAction } from "@/lib/mock/backend";
import { json, readBody } from "@/lib/mock/route-utils";

const attemptIdSchema = z.string().uuid();
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }).strict(),
  z.object({ action: z.literal("next"), attemptId: attemptIdSchema }).strict(),
  z.object({
    action: z.literal("answer"), attemptId: attemptIdSchema,
    position: z.number().int().positive(), selectedChoiceIndex: z.number().int().min(0).max(4),
  }).strict(),
  z.object({ action: z.literal("end"), attemptId: attemptIdSchema }).strict(),
]);

export async function POST(request: NextRequest) {
  const parsed = actionSchema.safeParse(await readBody(request));
  if (!parsed.success) return json({ error: "Invalid request." }, 400);
  const supabase = await createReadOnlyClient();
  const authorization = await authorizeMockExamAccess(supabase);
  if (authorization.kind === "unauthenticated") return json({ error: "Sign in to continue." }, 401);
  if (authorization.kind !== "authorized") return json({ error: "Quick Practice is unavailable for this account." }, 403);

  const call = quickAction(parsed.data);
  if (call.error?.code === "55000") {
    const { data } = await supabase.rpc("get_active_assessment", {});
    const active = activeAssessmentSchema.safeParse(data);
    if (active.success) return json({ data: { kind: "blocked", activeAssessment: active.data } });
  }
  if (call.error) return json({ error: "Quick Practice could not complete that action." }, call.error.code === "42501" ? 403 : 503);
  return json({ data: call.data });
}
