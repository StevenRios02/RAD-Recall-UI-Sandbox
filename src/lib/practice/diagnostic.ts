export type PracticeQuestion = {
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
  figureImage: null;
};

export type PracticeSession = {
  id: string;
  mode: "quick-practice";
  questions: PracticeQuestion[];
  answers: Array<number | null>;
  currentIndex: number;
  complete: boolean;
};

export function createPracticeSession(pool: PracticeQuestion[]): PracticeSession {
  const remaining = [...pool];
  const questions: PracticeQuestion[] = [];
  while (questions.length < 10 && remaining.length > 0) {
    const index = Math.floor(Math.random() * remaining.length);
    questions.push(remaining.splice(index, 1)[0]);
  }
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `session-${Date.now()}`,
    mode: "quick-practice",
    questions,
    answers: questions.map(() => null),
    currentIndex: 0,
    complete: false,
  };
}

export function countCorrect(session: PracticeSession): number {
  return session.questions.reduce((total, question, index) => total + (session.answers[index] === question.correct ? 1 : 0), 0);
}
