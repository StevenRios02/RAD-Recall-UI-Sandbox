import { z } from "zod";
import { activeAssessmentSchema } from "@/lib/assessments/active-assessment";

export const quickPracticeQuestionDtoSchema = z.object({
  contentCategory: z.string().nullable(),
  topic: z.string().nullable(),
  difficulty: z.string().nullable(),
  format: z.string().nullable(),
  question: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2).max(5),
}).strict();

export const quickPracticeAnswerDtoSchema = z.object({
  selectedChoiceIndex: z.number().int().min(0).max(4),
  isCorrect: z.boolean(),
  correctChoiceIndex: z.number().int().min(0).max(4),
  explanation: z.string(),
  selectedOptionExplanation: z.string().nullable().optional(),
}).strict();

export const quickPracticeSummarySchema = z.object({
  attemptId: z.string().uuid(),
  status: z.literal("ended"),
  endReason: z.enum(["learner_left", "bank_exhausted", "idle_timeout", "source_changed"]),
  startedAt: z.string().datetime({ offset: true }),
  finalizedAt: z.string().datetime({ offset: true }),
  totalQuestions: z.number().int().nonnegative(),
  answered: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
  incorrect: z.number().int().nonnegative(),
  unanswered: z.number().int().nonnegative(),
  accuracy: z.number().min(0).max(100),
}).strict();

export const quickPracticeStatsSchema = z.object({
  sessions: z.number().int().nonnegative(),
  answered: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
  incorrect: z.number().int().nonnegative(),
}).strict();

export const quickPracticeAttemptPayloadSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("active"),
    attemptId: z.string().uuid(),
    position: z.number().int().positive(),
    question: quickPracticeQuestionDtoSchema,
    answer: z.null(),
  }).strict(),
  z.object({
    kind: z.literal("answered"),
    attemptId: z.string().uuid(),
    position: z.number().int().positive(),
    question: quickPracticeQuestionDtoSchema,
    answer: quickPracticeAnswerDtoSchema,
  }).strict(),
  z.object({ kind: z.literal("ended"), summary: quickPracticeSummarySchema }).strict(),
  z.object({ kind: z.literal("blocked"), activeAssessment: activeAssessmentSchema }).strict(),
  z.object({ kind: z.literal("unavailable") }).strict(),
]);

export const quickPracticeResultSchema = z.object({
  summary: quickPracticeSummarySchema,
  items: z.array(z.object({
    position: z.number().int().positive(),
    question: quickPracticeQuestionDtoSchema,
    selectedChoiceIndex: z.number().int().min(0).max(4).optional(),
    correctChoiceIndex: z.number().int().min(0).max(4).optional(),
    isCorrect: z.boolean().optional(),
    explanation: z.string().optional(),
  }).strict().superRefine((item, context) => {
    const answerFieldsPresent = [
      item.selectedChoiceIndex !== undefined,
      item.correctChoiceIndex !== undefined,
      item.isCorrect !== undefined,
      item.explanation !== undefined,
    ];
    if (answerFieldsPresent.some(Boolean) && !answerFieldsPresent.every(Boolean)) {
      context.addIssue({ code: "custom", message: "Answer feedback must be complete or absent." });
    }
  })),
}).strict();

export type QuickPracticeQuestionDto = z.infer<typeof quickPracticeQuestionDtoSchema>;
export type QuickPracticeAnswerDto = z.infer<typeof quickPracticeAnswerDtoSchema>;
export type QuickPracticeSummary = z.infer<typeof quickPracticeSummarySchema>;
export type QuickPracticeStats = z.infer<typeof quickPracticeStatsSchema>;
export type QuickPracticeAttemptPayload = z.infer<typeof quickPracticeAttemptPayloadSchema>;
export type QuickPracticeResult = z.infer<typeof quickPracticeResultSchema>;
