import { z } from "zod";

export const activeAssessmentSchema = z.object({
  kind: z.literal("active"),
  mode: z.enum(["quick_practice", "mock_exam", "intake"]),
  attemptId: z.string().uuid(),
  startedAt: z.string().datetime({ offset: true }),
}).strict();

export type ActiveAssessment = z.infer<typeof activeAssessmentSchema>;

export function activeAssessmentHref(assessment: Pick<ActiveAssessment, "mode">) {
  switch (assessment.mode) {
    case "quick_practice": return "/practice/quick";
    case "mock_exam": return "/mock-exams";
    case "intake": return "/practice/intake";
  }
}
