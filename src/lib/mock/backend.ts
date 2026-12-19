/**
 * DESIGN PACKAGE ONLY. In-memory synthetic backend that replaces every
 * database call. State lives in the dev-server process and resets on restart.
 * Nothing here talks to a network, database, Auth provider or storage.
 */
import "server-only";
import { gradeResponse, summarizeScore, MOCK_EXAM_DURATION_SECONDS, type LearnerResponse, type PrivateExamItem } from "@/lib/mock-exams/model";
import type { DesignState } from "./design-state";
import {
  COMPLETED_EXAM_ID, SYNTHETIC_EXAM_ITEMS, SYNTHETIC_HISTORY, SYNTHETIC_QUESTIONS, SYNTHETIC_STATS, SYNTH_USER_ID,
  buildQuickResult, completedExamResponses, dateDaysFromNow, isoDaysFromNow, toQuestionDto,
  type SyntheticSummary,
} from "./synthetic-data";

type RpcResult = { data: unknown; error: { code: string; message: string } | null };
const ok = (data: unknown): RpcResult => ({ data, error: null });
const fail = (code: string, message = "synthetic error"): RpcResult => ({ data: null, error: { code, message } });

type QuickAttempt = { attemptId: string; startedAt: string; order: number[]; position: number; answers: Array<number | null> };
type ExamAttempt = {
  attemptId: string; startedAt: string; revision: number; currentItem: number; flagged: number[];
  responses: Record<string, LearnerResponse>; finalizedAt: string | null; review: boolean;
};
type Store = {
  profile: { first: string; last: string; exam: string | null };
  quick: QuickAttempt | null;
  endedQuick: Map<string, SyntheticSummary & { answers: Array<number | null>; order: number[] }>;
  exam: ExamAttempt | null;
};

const g = globalThis as unknown as { __radRecallDesignStore?: Store };
export function store(): Store {
  g.__radRecallDesignStore ??= {
    profile: { first: "Alex", last: "Sample", exam: dateDaysFromNow(74) },
    quick: null,
    endedQuick: new Map(),
    exam: null,
  };
  return g.__radRecallDesignStore;
}

function publicSummary(entry: SyntheticSummary): SyntheticSummary {
  const { attemptId, status, endReason, startedAt, finalizedAt, totalQuestions, answered, correct, incorrect, unanswered, accuracy } = entry;
  return { attemptId, status, endReason, startedAt, finalizedAt, totalQuestions, answered, correct, incorrect, unanswered, accuracy };
}

const randomId = () => globalThis.crypto.randomUUID();

/* ---------------- Quick Practice ---------------- */

function quickPayload(attempt: QuickAttempt, answered: boolean) {
  const question = SYNTHETIC_QUESTIONS[attempt.order[attempt.position - 1]];
  const base = { attemptId: attempt.attemptId, position: attempt.position, question: toQuestionDto(question) };
  if (!answered) return { kind: "active", ...base, answer: null };
  const selected = attempt.answers[attempt.position - 1] ?? 0;
  return {
    kind: "answered", ...base,
    answer: {
      selectedChoiceIndex: selected,
      isCorrect: selected === question.correct,
      correctChoiceIndex: question.correct,
      explanation: question.explanation,
      selectedOptionExplanation: question.optionExplanations[selected] ?? null,
    },
  };
}

function endQuick(reason: SyntheticSummary["endReason"] = "learner_left") {
  const attempt = store().quick;
  if (!attempt) return fail("42501");
  const answered = attempt.answers.filter((value) => value !== null).length;
  const correct = attempt.answers.reduce<number>((total, value, index) =>
    total + (value !== null && value === SYNTHETIC_QUESTIONS[attempt.order[index]].correct ? 1 : 0), 0);
  const summary: SyntheticSummary = {
    attemptId: attempt.attemptId, status: "ended", endReason: reason,
    startedAt: attempt.startedAt, finalizedAt: new Date().toISOString(),
    totalQuestions: attempt.order.length, answered, correct, incorrect: answered - correct,
    unanswered: attempt.order.length - answered,
    accuracy: answered === 0 ? 0 : Math.round((correct / answered) * 10000) / 100,
  };
  store().endedQuick.set(attempt.attemptId, { ...summary, answers: attempt.answers, order: attempt.order });
  store().quick = null;
  return summary;
}

export function quickAction(action: { action: string; attemptId?: string; position?: number; selectedChoiceIndex?: number }): RpcResult {
  const s = store();
  if (action.action === "start") {
    if (s.exam && !s.exam.finalizedAt) return fail("55000");
    if (!s.quick) {
      const offset = Math.floor(Math.random() * SYNTHETIC_QUESTIONS.length);
      const order = Array.from({ length: 10 }, (_, i) => (offset + i) % SYNTHETIC_QUESTIONS.length);
      s.quick = { attemptId: randomId(), startedAt: new Date().toISOString(), order, position: 1, answers: order.map(() => null) };
    }
    return ok(quickPayload(s.quick, s.quick.answers[s.quick.position - 1] !== null));
  }
  const attempt = s.quick;
  if (!attempt || attempt.attemptId !== action.attemptId) return fail("42501");
  if (action.action === "answer") {
    if (action.position !== attempt.position) return fail("22023");
    attempt.answers[attempt.position - 1] = action.selectedChoiceIndex ?? 0;
    return ok(quickPayload(attempt, true));
  }
  if (action.action === "next") {
    if (attempt.answers[attempt.position - 1] === null) return ok(quickPayload(attempt, false));
    if (attempt.position >= attempt.order.length) return ok({ kind: "ended", summary: endQuick("bank_exhausted") });
    attempt.position += 1;
    return ok(quickPayload(attempt, false));
  }
  if (action.action === "end") return ok(endQuick());
  return fail("22023");
}

/* ---------------- Mock Exam ---------------- */

const examItems = SYNTHETIC_EXAM_ITEMS as unknown as PrivateExamItem[];

function activeExamPayload(attempt: ExamAttempt) {
  const started = new Date(attempt.startedAt).getTime();
  return {
    kind: "active", attemptId: attempt.attemptId, startedAt: attempt.startedAt,
    deadlineAt: new Date(started + MOCK_EXAM_DURATION_SECONDS * 1000).toISOString(),
    serverNow: new Date().toISOString(), responseRevision: attempt.revision,
    currentItem: attempt.currentItem, flaggedItems: attempt.flagged,
    items: SYNTHETIC_EXAM_ITEMS.map((item) => ({
      number: item.number, stem: item.stem, options: item.options, responseType: item.responseType,
      selectionCount: item.selectionCount, taxonomy: item.taxonomy,
    })),
    responses: attempt.responses,
  };
}

function finalizedExamPayload(responses: Map<number, LearnerResponse>, finalizedAt: string, status: "submitted" | "timed_out", timeUsedSeconds: number) {
  const score = summarizeScore(examItems, responses);
  return {
    kind: "finalized", status, finalizedAt,
    result: { ...score, timeUsedSeconds },
    items: SYNTHETIC_EXAM_ITEMS.map((item) => {
      const response = responses.get(item.number) ?? null;
      return {
        number: item.number, stem: item.stem, options: item.options, responseType: item.responseType,
        selectionCount: item.selectionCount, taxonomy: item.taxonomy, pilot: item.pilot,
        correctResponse: Array.isArray(item.correctResponse) ? item.correctResponse : [item.correctResponse],
        explanation: item.explanation, response,
        correct: item.pilot || response === null ? null : gradeResponse(examItems[item.number - 1], response),
      };
    }),
  };
}

export function examRpc(name: string, args: Record<string, unknown> = {}): RpcResult {
  const s = store();
  const attempt = s.exam;
  switch (name) {
    case "get_mock_exam_overview":
      return ok({
        published: true, revision: "1.0.0", effectiveDate: "2027-03-01", durationSeconds: MOCK_EXAM_DURATION_SECONDS,
        itemCount: 230, scoredCount: 200,
        activeAttemptId: attempt && !attempt.finalizedAt ? attempt.attemptId : null, serverNow: new Date().toISOString(),
      });
    case "get_mock_exam_review_overview":
      return fail("42501", "no review grant in the design package");
    case "start_mock_exam_attempt":
    case "start_mock_exam_review_attempt": {
      if (s.quick) return fail("55000");
      if (!attempt || attempt.finalizedAt) {
        s.exam = {
          attemptId: randomId(), startedAt: new Date().toISOString(), revision: 0, currentItem: 1, flagged: [],
          responses: {}, finalizedAt: null, review: false,
        };
      }
      return ok({ attemptId: s.exam!.attemptId });
    }
    case "load_mock_exam_attempt": {
      if (!attempt || attempt.attemptId !== args.p_attempt_id) return fail("42501");
      if (attempt.finalizedAt) return ok({ kind: "finalized" });
      return ok(activeExamPayload(attempt));
    }
    case "save_mock_exam_response": {
      if (!attempt || attempt.attemptId !== args.p_attempt_id) return fail("42501");
      if (attempt.finalizedAt) return ok({ kind: "finalized" });
      if (args.p_expected_revision !== attempt.revision) return ok({ kind: "conflict", responseRevision: attempt.revision });
      attempt.responses[String(args.p_item_number)] = args.p_response as LearnerResponse;
      attempt.currentItem = Number(args.p_current_item);
      attempt.flagged = (args.p_flagged_items as number[]) ?? [];
      attempt.revision += 1;
      return ok({ kind: "saved", responseRevision: attempt.revision });
    }
    case "submit_mock_exam_attempt": {
      if (!attempt || attempt.attemptId !== args.p_attempt_id) return fail("42501");
      attempt.finalizedAt ??= new Date().toISOString();
      return ok({ kind: "finalized" });
    }
    case "get_mock_exam_result": {
      if (args.p_attempt_id === COMPLETED_EXAM_ID) {
        return ok(finalizedExamPayload(completedExamResponses(), isoDaysFromNow(-3, 17), "submitted", 198 * 60 + 14));
      }
      if (attempt && attempt.attemptId === args.p_attempt_id) {
        if (!attempt.finalizedAt) return ok({ kind: "not_finalized" });
        const responses = new Map<number, LearnerResponse>(
          Object.entries(attempt.responses).map(([key, value]) => [Number(key), value]),
        );
        const used = Math.max(0, Math.round((new Date(attempt.finalizedAt).getTime() - new Date(attempt.startedAt).getTime()) / 1000));
        return ok(finalizedExamPayload(responses, attempt.finalizedAt, "submitted", used));
      }
      // Any other id: show the sample completed result so the results layout is always previewable.
      return ok(finalizedExamPayload(completedExamResponses(), isoDaysFromNow(-3, 17), "submitted", 198 * 60 + 14));
    }
    default:
      return fail("42883", `unknown synthetic rpc ${name}`);
  }
}

/* ---------------- RPC router used by the mock client ---------------- */

export function mockRpc(name: string, args: Record<string, unknown> | undefined, state: DesignState): RpcResult {
  if (state === "unavailable") return fail("XX000", "synthetic outage");
  if (state !== "learner") return fail("42501", "synthetic: account not eligible in this design state");
  const s = store();
  switch (name) {
    case "get_quick_practice_stats":
      return ok(SYNTHETIC_STATS);
    case "get_quick_practice_history": {
      const ended = [...s.endedQuick.values()].reverse().map((entry) => publicSummary(entry));
      return ok([...ended, ...SYNTHETIC_HISTORY].slice(0, Number(args?.p_limit ?? 20)));
    }
    case "get_quick_practice_result": {
      const id = String(args?.p_attempt_id ?? "");
      const ended = s.endedQuick.get(id);
      if (ended) {
        const { answers, order } = ended;
        const summary = publicSummary(ended);
        const items = order.map((qIndex, index) => {
          const question = SYNTHETIC_QUESTIONS[qIndex];
          const base = { position: index + 1, question: toQuestionDto(question) };
          const selected = answers[index];
          if (selected === null || selected === undefined) return base;
          return { ...base, selectedChoiceIndex: selected, correctChoiceIndex: question.correct, isCorrect: selected === question.correct, explanation: question.explanation };
        });
        return ok({ summary, items });
      }
      const known = SYNTHETIC_HISTORY.find((entry) => entry.attemptId === id) ?? { ...SYNTHETIC_HISTORY[0], attemptId: id };
      return ok(buildQuickResult(known));
    }
    case "get_active_assessment":
      if (s.quick) return ok({ kind: "active", mode: "quick_practice", attemptId: s.quick.attemptId, startedAt: s.quick.startedAt });
      if (s.exam && !s.exam.finalizedAt) return ok({ kind: "active", mode: "mock_exam", attemptId: s.exam.attemptId, startedAt: s.exam.startedAt });
      return ok(null);
    case "register_intake_assessment":
      return fail("42501", "Intake Diagnostic is deferred");
    default:
      return examRpc(name, args ?? {});
  }
}

export { SYNTH_USER_ID };
