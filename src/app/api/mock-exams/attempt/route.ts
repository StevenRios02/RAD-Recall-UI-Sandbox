// DESIGN PACKAGE STUB. Same path and response shape as the source route, but no
// authentication, database, email or storage work happens here. Not deployable.
import type { NextRequest } from "next/server";
import { z } from "zod";
import { authorizeMockExamAccess } from "@/lib/mock-exams/access";
import { activeAssessmentSchema } from "@/lib/assessments/active-assessment";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { json, readBody } from "@/lib/mock/route-utils";

const idSchema = z.string().uuid();
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }).strict(),
  z.object({ action: z.literal("reviewStart") }).strict(),
  z.object({ action: z.literal("load"), attemptId: idSchema }).strict(),
  z.object({
    action: z.literal("save"), attemptId: idSchema,
    itemNumber: z.number().int().min(1).max(230),
    response: z.union([z.string().min(1).max(8000), z.array(z.string().min(1).max(200)).max(20), z.null()]),
    expectedRevision: z.number().int().nonnegative(),
    currentItem: z.number().int().min(1).max(230),
    flaggedItems: z.array(z.number().int().min(1).max(230)).max(230),
  }).strict(),
  z.object({ action: z.literal("submit"), attemptId: idSchema }).strict(),
  z.object({ action: z.literal("result"), attemptId: idSchema }).strict(),
]);

export async function POST(request: NextRequest) {
  const parsed = actionSchema.safeParse(await readBody(request));
  if (!parsed.success) return json({ error: "Invalid request." }, 400);
  const supabase = await createReadOnlyClient();
  const authorization = await authorizeMockExamAccess(supabase);
  if (authorization.kind === "unauthenticated") return json({ error: "Sign in to continue." }, 401);
  if (authorization.kind === "unconfirmed") return json({ error: "Confirm your email to continue." }, 403);
  if (authorization.kind === "profile-incomplete") return json({ error: "Complete your profile setup to continue." }, 403);
  if (authorization.kind === "ineligible") return json({ error: "This account cannot access mock exams." }, 403);
  if (authorization.kind !== "authorized") return json({ error: "Mock exams are temporarily unavailable." }, 503);

  const input = parsed.data;
  const call = input.action === "start" ? await supabase.rpc("start_mock_exam_attempt", {})
    : input.action === "reviewStart" ? await supabase.rpc("start_mock_exam_review_attempt", {})
    : input.action === "load" ? await supabase.rpc("load_mock_exam_attempt", { p_attempt_id: input.attemptId })
    : input.action === "save" ? await supabase.rpc("save_mock_exam_response", {
      p_attempt_id: input.attemptId, p_item_number: input.itemNumber, p_response: input.response,
      p_expected_revision: input.expectedRevision, p_current_item: input.currentItem, p_flagged_items: input.flaggedItems,
    })
    : input.action === "submit" ? await supabase.rpc("submit_mock_exam_attempt", { p_attempt_id: input.attemptId })
    : await supabase.rpc("get_mock_exam_result", { p_attempt_id: input.attemptId });

  if (!call.error) return json({ data: call.data });
  if (call.error.code === "55000") {
    const { data } = await supabase.rpc("get_active_assessment", {});
    const active = activeAssessmentSchema.safeParse(data);
    if (active.success) return json({ error: "Another assessment is in progress.", activeAssessment: active.data }, 409);
  }
  if (call.error.code === "42501") return json({ error: "This attempt is unavailable." }, 403);
  return json({ error: "The mock-exam service is temporarily unavailable." }, 503);
}
