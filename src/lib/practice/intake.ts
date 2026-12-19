import {
  getEligibleQuickPracticeQuestions,
  type QuickPracticeQuestion,
} from "@/lib/practice/quick-session";

export const INTAKE_CONFIG = {
  mode: "intake",
  totalQuestions: 20,
  questionsPerDomain: 5,
  requiredDomains: ["Patient Care", "Safety", "Image Production", "Procedures"],
} as const;

export type IntakeDomain = (typeof INTAKE_CONFIG.requiredDomains)[number];
export type IntakeQuestion = QuickPracticeQuestion;
export type IntakeResponse = { questionId: string; selectedChoiceIndex: number };
export type IntakeSession = {
  id: string;
  mode: "intake";
  questions: IntakeQuestion[];
  responses: Array<IntakeResponse | null>;
  currentIndex: number;
  complete: boolean;
};

export type IntakeSelection =
  | { available: true; questions: IntakeQuestion[]; domainCounts: Record<IntakeDomain, number> }
  | { available: false; insufficientDomains: Array<{ domain: IntakeDomain; available: number }>; domainCounts: Record<IntakeDomain, number> };

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function selectIntakeQuestions(
  pool: IntakeQuestion[],
  random: () => number = Math.random,
): IntakeSelection {
  const eligible = getEligibleQuickPracticeQuestions(pool);
  const grouped = Object.fromEntries(
    INTAKE_CONFIG.requiredDomains.map((domain) => [
      domain,
      eligible.filter((question) => question.contentCategory === domain),
    ]),
  ) as Record<IntakeDomain, IntakeQuestion[]>;
  const domainCounts = Object.fromEntries(
    INTAKE_CONFIG.requiredDomains.map((domain) => [domain, grouped[domain].length]),
  ) as Record<IntakeDomain, number>;
  const insufficientDomains = INTAKE_CONFIG.requiredDomains.flatMap((domain) => (
    grouped[domain].length < INTAKE_CONFIG.questionsPerDomain
      ? [{ domain, available: grouped[domain].length }]
      : []
  ));

  if (insufficientDomains.length > 0) {
    return { available: false, insufficientDomains, domainCounts };
  }

  const selected = INTAKE_CONFIG.requiredDomains.flatMap((domain) => (
    shuffled(grouped[domain], random).slice(0, INTAKE_CONFIG.questionsPerDomain)
  ));
  return { available: true, questions: shuffled(selected, random), domainCounts };
}

export function createIntakeSession(
  selectedQuestions: IntakeQuestion[],
  random: () => number = Math.random,
): IntakeSession | null {
  const selection = selectIntakeQuestions(selectedQuestions, random);
  if (!selection.available) return null;
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `intake-${Date.now()}`,
    mode: "intake",
    questions: selection.questions,
    responses: selection.questions.map(() => null),
    currentIndex: 0,
    complete: false,
  };
}

export function calculateIntakeResults(session: IntakeSession) {
  const domains = INTAKE_CONFIG.requiredDomains.map((domain) => {
    const domainQuestions = session.questions.filter((question) => question.contentCategory === domain);
    const correct = domainQuestions.reduce((total, question) => {
      const index = session.questions.indexOf(question);
      return total + (session.responses[index]?.selectedChoiceIndex === question.correct ? 1 : 0);
    }, 0);
    return {
      domain,
      correct,
      denominator: INTAKE_CONFIG.questionsPerDomain,
      percentage: Math.round((correct / INTAKE_CONFIG.questionsPerDomain) * 100),
      missed: domainQuestions.flatMap((question) => {
        const index = session.questions.indexOf(question);
        const response = session.responses[index];
        return response && response.selectedChoiceIndex !== question.correct
          ? [{ question, response }]
          : [];
      }),
    };
  });
  const correct = domains.reduce((total, domain) => total + domain.correct, 0);

  return {
    correct,
    total: INTAKE_CONFIG.totalQuestions,
    percentage: Math.round((correct / INTAKE_CONFIG.totalQuestions) * 100),
    domains,
  };
}
