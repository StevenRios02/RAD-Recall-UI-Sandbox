import { expectedExamDateSchema } from "./profile-schema";

export type ExamDateState =
  | { kind: "missing" }
  | { kind: "past"; date: string }
  | { kind: "today"; date: string }
  | { kind: "future"; date: string; daysRemaining: number };

// Both arguments are date-only values. The caller supplies today's UTC date;
// no clock, browser timezone, or authorization decision lives in this helper.
export function examDateState(
  expectedExamDate: string | null,
  todayUtc: string,
): ExamDateState {
  const today = expectedExamDateSchema.parse(todayUtc);
  if (expectedExamDate === null) return { kind: "missing" };

  const date = expectedExamDateSchema.parse(expectedExamDate);
  const daysRemaining = Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`))
      / 86_400_000,
  );

  if (daysRemaining < 0) return { kind: "past", date };
  if (daysRemaining === 0) return { kind: "today", date };
  return { kind: "future", date, daysRemaining };
}
