export const QUICK_PRACTICE_QUESTION_COUNT = 10;
export const QUICK_PRACTICE_CANDIDATE_LIMIT = 20;

export type QuickPracticeQuestion = {
  id: string;
  contentCategory: string;
  subcategory: string;
  topic: string;
  proceduresContentArea: string;
  difficulty: string;
  format: string;
  question: string;
  choices: string[];
  correct: number;
  explanation: string;
  optionExplanations?: Array<string | null>;
  figureImage: null;
};

export type QuickPracticeResponse = {
  questionId: string;
  selectedChoiceIndex: number;
};

export type QuickPracticeSession = {
  id: string;
  questions: QuickPracticeQuestion[];
  responses: Array<QuickPracticeResponse | null>;
  currentIndex: number;
  complete: boolean;
};

export function isEligibleQuickPracticeQuestion(question: QuickPracticeQuestion): boolean {
  return Boolean(
    question.id.trim() &&
    question.contentCategory.trim() &&
    question.topic.trim() &&
    question.difficulty.trim() &&
    question.question.trim() &&
    question.choices.length >= 2 &&
    question.choices.length <= 5 &&
    question.choices.every((choice) => choice.trim()) &&
    Number.isInteger(question.correct) &&
    question.correct >= 0 &&
    question.correct < question.choices.length &&
    question.explanation.trim(),
  );
}

export function getEligibleQuickPracticeQuestions(pool: QuickPracticeQuestion[]) {
  const seen = new Set<string>();
  return pool.filter((question) => {
    if (!isEligibleQuickPracticeQuestion(question) || seen.has(question.id)) return false;
    seen.add(question.id);
    return true;
  });
}

function shuffled<T>(items: T[], random: () => number) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function sampleQuickPracticeCandidates(
  pool: QuickPracticeQuestion[],
  limit = QUICK_PRACTICE_CANDIDATE_LIMIT,
  random: () => number = Math.random,
) {
  return shuffled(getEligibleQuickPracticeQuestions(pool), random).slice(0, limit);
}

export function createQuickPracticeSession(
  pool: QuickPracticeQuestion[],
  previousQuestionIds: string[] = [],
  random: () => number = Math.random,
): QuickPracticeSession | null {
  const candidates = getEligibleQuickPracticeQuestions(pool);
  if (candidates.length < QUICK_PRACTICE_QUESTION_COUNT) return null;

  let questions = shuffled(candidates, random).slice(0, QUICK_PRACTICE_QUESTION_COUNT);
  const previous = new Set(previousQuestionIds);
  const matchesPrevious =
    questions.length === previous.size &&
    questions.every((question) => previous.has(question.id));

  if (matchesPrevious && candidates.length > QUICK_PRACTICE_QUESTION_COUNT) {
    const replacement = shuffled(
      candidates.filter((question) => !questions.some((selected) => selected.id === question.id)),
      random,
    )[0];
    questions = shuffled([...questions.slice(0, -1), replacement], random);
  }

  return {
    id: globalThis.crypto?.randomUUID?.() ?? `quick-${Date.now()}-${Math.random()}`,
    questions,
    responses: questions.map(() => null),
    currentIndex: 0,
    complete: false,
  };
}

export function calculateQuickPracticeResults(session: QuickPracticeSession) {
  const correct = session.responses.reduce((count, response, index) => (
    count + (response?.selectedChoiceIndex === session.questions[index]?.correct ? 1 : 0)
  ), 0);
  const missed = session.questions.flatMap((question, index) => {
    const response = session.responses[index];
    return response && response.selectedChoiceIndex !== question.correct
      ? [{ question, response }]
      : [];
  });

  return {
    correct,
    incorrect: session.questions.length - correct,
    percentage: session.questions.length === 0 ? 0 : Math.round((correct / session.questions.length) * 100),
    missed,
  };
}
