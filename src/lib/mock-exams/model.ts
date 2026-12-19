import "server-only";
import { z } from "zod";
import { EXAM_ALLOCATIONS, MOCK_EXAM_DURATION_SECONDS, MOCK_EXAM_SPEC_EFFECTIVE_DATE } from "./constants";

export { EXAM_ALLOCATIONS, MOCK_EXAM_DURATION_SECONDS, MOCK_EXAM_SPEC_EFFECTIVE_DATE } from "./constants";

const taxonomySchema = z.enum(Object.keys(EXAM_ALLOCATIONS) as [keyof typeof EXAM_ALLOCATIONS, ...(keyof typeof EXAM_ALLOCATIONS)[]]);
const optionSchema = z.object({ id: z.string().min(1), text: z.string().min(1) });
const itemBase = z.object({
  number: z.number().int().min(1).max(230),
  stem: z.string().min(1),
  options: z.array(optionSchema).min(2),
  taxonomy: taxonomySchema,
  topic: z.string().min(1).nullable(),
  pilot: z.boolean(),
  explanation: z.string().min(1),
});

const singleItemSchema = itemBase.extend({
  responseType: z.literal("single"),
  selectionCount: z.null(),
  correctResponse: z.string().min(1),
});
const multiItemSchema = itemBase.extend({
  responseType: z.literal("multi"),
  selectionCount: z.number().int().min(2),
  correctResponse: z.array(z.string().min(1)).min(2),
});
const orderedItemSchema = itemBase.extend({
  responseType: z.literal("ordered"),
  selectionCount: z.null(),
  correctResponse: z.array(z.string().min(1)).min(2),
});

export const privateExamItemSchema = z.discriminatedUnion("responseType", [
  singleItemSchema,
  multiItemSchema,
  orderedItemSchema,
]);
export type PrivateExamItem = z.infer<typeof privateExamItemSchema>;

export const examRevisionInputSchema = z.object({
  formatVersion: z.literal(1),
  slug: z.literal("mock-exam-1"),
  revision: z.string().regex(/^\d+\.\d+\.\d+$/),
  targetSpecification: z.literal("ARRT Radiography"),
  effectiveDate: z.literal(MOCK_EXAM_SPEC_EFFECTIVE_DATE),
  durationSeconds: z.literal(MOCK_EXAM_DURATION_SECONDS),
  sourceDocumentSha256: z.string().regex(/^[a-f0-9]{64}$/),
  sourceProvenance: z.object({
    extracted: z.literal(true),
    programmaticallyReconciled: z.literal(true),
    visuallyChecked: z.literal(true),
    approvedForPublication: z.literal(true),
  }).strict(),
  ownerReportedProvenance: z.literal("professional review and AI copyright/trademark audit reported by owner"),
  items: z.array(privateExamItemSchema).length(230),
  worksheetScoredNumbers: z.array(z.number().int().min(1).max(230)).length(200),
  allocations: z.record(taxonomySchema, z.number().int().nonnegative()),
});
export type ExamRevisionInput = z.infer<typeof examRevisionInputSchema>;

export type ExamValidationIssue = { code: string; message: string };

export function validateExamRevision(input: unknown):
  | { ok: true; revision: ExamRevisionInput }
  | { ok: false; issues: ExamValidationIssue[] } {
  const parsed = examRevisionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        code: issue.code,
        message: issue.path.length ? `Invalid exam field: ${issue.path.join(".")}` : "Invalid exam revision.",
      })),
    };
  }

  const exam = parsed.data;
  const issues: ExamValidationIssue[] = [];
  const numbers = exam.items.map((item) => item.number);
  if (new Set(numbers).size !== 230 || numbers.some((n, i) => n !== i + 1)) {
    issues.push({ code: "question_sequence", message: "Question numbers must be unique and contiguous from 1 through 230." });
  }

  const itemByNumber = new Map(exam.items.map((item) => [item.number, item]));
  for (const item of exam.items) {
    const optionIds = item.options.map((option) => option.id);
    if (new Set(optionIds).size !== optionIds.length) {
      issues.push({ code: "duplicate_option", message: `Question ${item.number} has duplicate option identifiers.` });
    }
    const response = typeof item.correctResponse === "string" ? [item.correctResponse] : item.correctResponse;
    if (new Set(response).size !== response.length || response.some((id) => !optionIds.includes(id))) {
      issues.push({ code: "invalid_key", message: `Question ${item.number} has an invalid keyed response.` });
      continue;
    }
    if (item.responseType === "single" && response.length !== 1) {
      issues.push({ code: "invalid_single_key", message: `Question ${item.number} must have exactly one keyed option.` });
    }
    if (item.responseType === "multi" && item.selectionCount !== response.length) {
      issues.push({ code: "invalid_multi_key", message: `Question ${item.number} keyed response does not match its selection count.` });
    }
    if (item.responseType === "ordered" && (response.length !== optionIds.length || optionIds.some((id) => !response.includes(id)))) {
      issues.push({ code: "invalid_ordered_key", message: `Question ${item.number} key must be a complete option permutation.` });
    }
  }

  const pilots = exam.items.filter((item) => item.pilot).map((item) => item.number);
  if (pilots.length !== 30) issues.push({ code: "pilot_count", message: "Exactly 30 items must be marked as unscored pilots." });
  const worksheet = exam.worksheetScoredNumbers;
  if (new Set(worksheet).size !== worksheet.length) issues.push({ code: "worksheet_duplicate", message: "The scoring worksheet contains duplicate item numbers." });
  const expectedScored = exam.items.filter((item) => !item.pilot).map((item) => item.number).sort((a, b) => a - b);
  if (worksheet.slice().sort((a, b) => a - b).join(",") !== expectedScored.join(",")) {
    issues.push({ code: "worksheet_membership", message: "The scoring worksheet must include every scored item exactly once and no pilots." });
  }

  for (const [taxonomy, expected] of Object.entries(EXAM_ALLOCATIONS)) {
    const actual = exam.items.filter((item) => !item.pilot && item.taxonomy === taxonomy).length;
    if (exam.allocations[taxonomy as keyof typeof EXAM_ALLOCATIONS] !== expected || actual !== expected) {
      issues.push({ code: "taxonomy_allocation", message: `Scored allocation does not reconcile for ${taxonomy}.` });
    }
  }
  for (const n of pilots) if (worksheet.includes(n)) issues.push({ code: "pilot_scored", message: `Pilot item ${n} appears in the scored worksheet.` });
  for (const n of worksheet) if (!itemByNumber.has(n)) issues.push({ code: "worksheet_unknown_item", message: `Worksheet references unknown item ${n}.` });

  return issues.length ? { ok: false, issues } : { ok: true, revision: exam };
}

export type ActiveExamItem = Pick<PrivateExamItem, "number" | "stem" | "options" | "responseType" | "selectionCount" | "taxonomy">;
export const activeExamPayloadSchema = z.object({
  kind: z.literal("active"),
  attemptId: z.string().uuid(),
  startedAt: z.string().datetime({ offset: true }),
  deadlineAt: z.string().datetime({ offset: true }),
  serverNow: z.string().datetime({ offset: true }),
  responseRevision: z.number().int().nonnegative(),
  currentItem: z.number().int().min(1).max(230),
  flaggedItems: z.array(z.number().int().min(1).max(230)),
  items: z.array(z.object({
    number: z.number().int().min(1).max(230),
    stem: z.string(),
    options: z.array(optionSchema.strict()),
    responseType: z.enum(["single", "multi", "ordered"]),
    selectionCount: z.number().int().positive().nullable(),
    taxonomy: taxonomySchema,
  }).strict()).length(230),
  responses: z.record(z.string(), z.union([z.string(), z.array(z.string()), z.null()])),
}).strict();
export type ActiveExamPayload = z.infer<typeof activeExamPayloadSchema>;

export function toActiveExamItem(item: PrivateExamItem): ActiveExamItem {
  return {
    number: item.number,
    stem: item.stem,
    options: item.options,
    responseType: item.responseType,
    selectionCount: item.selectionCount,
    taxonomy: item.taxonomy,
  };
}

export type LearnerResponse = string | string[] | null;
export type ScoreSummary = {
  correct: number;
  incorrect: number;
  unanswered: number;
  invalidOrIncomplete: number;
  scoredTotal: 200;
  percentage: number;
};

export function gradeResponse(item: PrivateExamItem, response: LearnerResponse): boolean {
  if (response === null) return false;
  if (item.responseType === "single") return typeof response === "string" && response === item.correctResponse;
  if (!Array.isArray(response)) return false;
  if (item.responseType === "multi") {
    return response.length === item.selectionCount && new Set(response).size === response.length &&
      response.slice().sort().join("\u0000") === item.correctResponse.slice().sort().join("\u0000");
  }
  return response.length === item.correctResponse.length && response.join("\u0000") === item.correctResponse.join("\u0000");
}

export function summarizeScore(items: PrivateExamItem[], responses: Map<number, LearnerResponse>): ScoreSummary {
  let correct = 0;
  let unanswered = 0;
  let invalidOrIncomplete = 0;
  for (const item of items.filter((entry) => !entry.pilot)) {
    const response = responses.get(item.number) ?? null;
    if (response === null) unanswered++;
    else if (item.responseType !== "single" && !Array.isArray(response)) invalidOrIncomplete++;
    else if (item.responseType === "multi" && response.length !== item.selectionCount) invalidOrIncomplete++;
    else if (item.responseType === "ordered" && (response.length !== item.options.length || new Set(response).size !== response.length)) invalidOrIncomplete++;
    else if (!gradeResponse(item, response)) invalidOrIncomplete++;
    else correct++;
  }
  const incorrect = 200 - correct - unanswered;
  return { correct, incorrect, unanswered, invalidOrIncomplete, scoredTotal: 200, percentage: Math.round((correct / 200) * 10000) / 100 };
}
