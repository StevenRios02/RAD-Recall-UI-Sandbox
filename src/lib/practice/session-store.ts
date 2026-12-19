import { countCorrect, type PracticeSession } from "./diagnostic";

export const PRACTICE_SESSION_STORAGE_KEY = "rad-quick-practice-session-v1";

let sessionSnapshot: PracticeSession | null = null;
let hasReadSession = false;
const sessionListeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChoiceIndex(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === "number" && value >= 0 && value <= 3;
}

function isPracticeQuestion(value: unknown): boolean {
  return isRecord(value)
    && typeof value.id === "string"
    && typeof value.contentCategory === "string"
    && typeof value.question === "string"
    && Array.isArray(value.choices)
    && value.choices.length === 4
    && value.choices.every((choice) => typeof choice === "string")
    && isChoiceIndex(value.correct)
    && typeof value.explanation === "string";
}

export function readStoredPracticeSession(storage?: Pick<Storage, "getItem">): PracticeSession | null {
  try {
    const raw = (storage ?? window.sessionStorage).getItem(PRACTICE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.mode !== "quick-practice" || typeof value.id !== "string" || typeof value.complete !== "boolean") return null;
    if (!Array.isArray(value.questions) || value.questions.length === 0 || !Array.isArray(value.answers) || value.answers.length !== value.questions.length) return null;
    if (!Number.isInteger(value.currentIndex) || (value.currentIndex as number) < 0 || (value.currentIndex as number) >= value.questions.length) return null;
    if (!value.questions.every(isPracticeQuestion)) return null;
    if (!value.answers.every((answer) => answer === null || isChoiceIndex(answer))) return null;
    return value as unknown as PracticeSession;
  } catch {
    return null;
  }
}

export function savePracticeSession(session: PracticeSession) {
  sessionSnapshot = session;
  hasReadSession = true;
  try { window.sessionStorage.setItem(PRACTICE_SESSION_STORAGE_KEY, JSON.stringify(session)); } catch { /* This tab can continue in memory. */ }
  sessionListeners.forEach((listener) => listener());
}

export function subscribeToPracticeSession(listener: () => void) {
  sessionListeners.add(listener);
  if (!hasReadSession) {
    sessionSnapshot = readStoredPracticeSession();
    hasReadSession = true;
    queueMicrotask(() => sessionListeners.forEach((subscriber) => subscriber()));
  }
  return () => sessionListeners.delete(listener);
}

export function getPracticeSessionSnapshot() { return sessionSnapshot; }
export function getServerPracticeSessionSnapshot() { return null; }

export function summarizeCompletedPracticeSession(session: PracticeSession | null) {
  if (!session?.complete || session.questions.length === 0 || session.answers.length !== session.questions.length || session.answers.some((answer) => answer === null)) return null;
  return { correct: countCorrect(session), total: session.questions.length };
}
