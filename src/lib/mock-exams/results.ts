import { z } from "zod";
import { EXAM_ALLOCATIONS } from "./constants";

const itemSchema = z.object({
  number: z.number().int().min(1).max(230),
  stem: z.string(),
  options: z.array(z.object({ id: z.string(), text: z.string() }).strict()),
  responseType: z.enum(["single", "multi", "ordered"]),
  selectionCount: z.number().int().positive().nullable(),
  taxonomy: z.enum(Object.keys(EXAM_ALLOCATIONS) as [keyof typeof EXAM_ALLOCATIONS, ...(keyof typeof EXAM_ALLOCATIONS)[]]),
  pilot: z.boolean(),
  correctResponse: z.array(z.string()),
  explanation: z.string(),
  response: z.union([z.string(), z.array(z.string()), z.null()]),
  correct: z.boolean().nullable(),
}).strict();

export const finalizedMockExamResultSchema = z.object({
  kind: z.literal("finalized"),
  status: z.enum(["submitted", "timed_out"]),
  finalizedAt: z.string().datetime({ offset: true }),
  result: z.object({
    correct: z.number().int().min(0),
    incorrect: z.number().int().min(0),
    unanswered: z.number().int().min(0),
    invalidOrIncomplete: z.number().int().min(0),
    scoredTotal: z.literal(200),
    percentage: z.number().min(0).max(100),
    timeUsedSeconds: z.number().int().min(0),
  }).strict(),
  items: z.array(itemSchema).length(230),
}).strict();

export type FinalizedMockExamResult = z.infer<typeof finalizedMockExamResultSchema>;

export function parseFinalizedMockExamResult(input: unknown): FinalizedMockExamResult | null {
  const parsed = finalizedMockExamResultSchema.safeParse(input);
  if (!parsed.success) return null;
  const result = parsed.data;
  if (result.items.some((item, index) => item.number !== index + 1)) return null;
  const pilots = result.items.filter((item) => item.pilot);
  const scored = result.items.filter((item) => !item.pilot);
  if (pilots.length !== 30 || scored.length !== 200) return null;
  if (result.result.correct + result.result.incorrect + result.result.unanswered !== 200) return null;
  const correct = scored.filter((item) => item.correct === true).length;
  const unanswered = scored.filter((item) => item.response === null).length;
  if (result.result.correct !== correct || result.result.unanswered !== unanswered || result.result.incorrect !== 200 - correct - unanswered) return null;
  if (result.result.invalidOrIncomplete > result.result.incorrect) return null;
  const percentage = Math.round((result.result.correct / 200) * 10000) / 100;
  if (result.result.percentage !== percentage) return null;
  if (result.items.some((item) => item.pilot || item.response === null
    ? item.correct !== null
    : typeof item.correct !== "boolean")) return null;
  for (const [taxonomy, target] of Object.entries(EXAM_ALLOCATIONS)) {
    if (scored.filter((item) => item.taxonomy === taxonomy).length !== target) return null;
  }
  return result;
}
