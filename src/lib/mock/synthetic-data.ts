/**
 * DESIGN PACKAGE ONLY. Every value in this file is synthetic.
 * No real learner, account, assessment record, question, exam item or answer key
 * from RAD Recall is present. Question text below is generic placeholder
 * content written for layout testing, not exam-verified study material.
 */
import { EXAM_ALLOCATIONS } from "@/lib/mock-exams/constants";

export const SYNTH_USER_ID = "7d1c2f4e-0a53-4b8e-9c61-2f3a5b7d9e10";
export const SYNTH_EMAIL = "alex.sample@example.invalid";
export const SYNTH_PROFILE = { firstName: "Alex", lastName: "Sample" };

export const COMPLETED_EXAM_ID = "5e1a0000-0000-4000-8000-0000000000e1";

const DAY = 24 * 60 * 60 * 1000;

export function isoDaysFromNow(days: number, hour = 14) {
  const d = new Date(Date.now() + days * DAY);
  d.setUTCHours(hour, 12, 0, 0);
  return d.toISOString();
}

export function dateDaysFromNow(days: number) {
  return isoDaysFromNow(days).slice(0, 10);
}

/* ---------- Profile ---------- */

export function syntheticProfileRow(overrides?: { first?: string; last?: string; exam?: string | null }) {
  return {
    id: SYNTH_USER_ID,
    first_name: overrides?.first ?? SYNTH_PROFILE.firstName,
    last_name: overrides?.last ?? SYNTH_PROFILE.lastName,
    expected_exam_date: overrides?.exam === undefined ? dateDaysFromNow(74) : overrides.exam,
    active_modality: "Radiography" as const,
  };
}

/* ---------- Quick Practice ---------- */

export type SyntheticQuestion = {
  contentCategory: string;
  topic: string;
  difficulty: string;
  format: string;
  question: string;
  choices: string[];
  correct: number;
  explanation: string;
  optionExplanations: Array<string | null>;
};

const q = (
  contentCategory: string, topic: string, difficulty: string, question: string,
  choices: string[], correct: number, explanation: string,
): SyntheticQuestion => ({
  contentCategory, topic, difficulty, format: "Multiple choice", question, choices, correct, explanation,
  optionExplanations: choices.map((_, i) => (i === correct ? "Correct: matches the sample explanation." : "Not the best answer for this sample item.")),
});

export const SYNTHETIC_QUESTIONS: SyntheticQuestion[] = [
  q("Patient Care", "Communication (sample)", "Foundational", "A patient seems anxious before a routine examination. Which first step best supports the patient? (Sample item)", ["Begin immediately to save time", "Introduce yourself and explain the procedure in plain language", "Ask a family member to explain it", "Skip the explanation if the patient is quiet"], 1, "Sample explanation: clear introductions and plain-language explanations build trust and support informed cooperation."),
  q("Patient Care", "Infection control (sample)", "Foundational", "Which action is the most basic way to reduce the spread of infection between patients? (Sample item)", ["Wearing the same gloves all day", "Hand hygiene before and after patient contact", "Wiping equipment once per shift", "Opening windows"], 1, "Sample explanation: hand hygiene is the single most effective baseline measure."),
  q("Patient Care", "Patient identification (sample)", "Intermediate", "Which combination is best for confirming a patient's identity? (Sample item)", ["Room number only", "Two patient identifiers such as name and date of birth", "The patient's appearance", "The order's priority level"], 1, "Sample explanation: use two independent identifiers every time."),
  q("Safety", "Dose units (sample)", "Foundational", "Which quantity describes absorbed dose in the SI system? (Sample item)", ["Gray", "Sievert", "Becquerel", "Coulomb per kilogram"], 0, "Sample explanation: the gray measures absorbed dose; the sievert is used for equivalent and effective dose."),
  q("Safety", "Radiation protection (sample)", "Intermediate", "Which principle asks that exposure be kept as low as reasonably achievable? (Sample item)", ["ALARA", "SID", "kVp", "Inverse square"], 0, "Sample explanation: ALARA guides time, distance and shielding choices."),
  q("Safety", "Distance (sample)", "Intermediate", "If the distance from a source doubles, the exposure rate becomes approximately: (Sample item)", ["Four times greater", "Twice as great", "One half", "One quarter"], 3, "Sample explanation: the inverse square relationship reduces intensity to one quarter."),
  q("Image Production", "Receptor exposure (sample)", "Intermediate", "Which change most directly increases the quantity of x-ray photons produced? (Sample item)", ["Increasing mAs", "Decreasing mAs", "Decreasing the grid ratio", "Increasing the OID"], 0, "Sample explanation: mAs is directly proportional to the number of photons produced."),
  q("Image Production", "Image evaluation (sample)", "Advanced", "Motion unsharpness is best reduced by which adjustment? (Sample item)", ["Longer exposure time", "Shorter exposure time", "Smaller focal spot only", "Greater OID"], 1, "Sample explanation: a shorter exposure time freezes motion."),
  q("Image Production", "Equipment (sample)", "Intermediate", "What is the primary purpose of a radiographic grid? (Sample item)", ["Increase scatter reaching the receptor", "Absorb scatter before it reaches the receptor", "Reduce patient dose", "Increase focal spot size"], 1, "Sample explanation: grids absorb scatter and improve contrast."),
  q("Procedures", "Positioning (sample)", "Foundational", "Which projection is commonly used to demonstrate the PA chest with the patient upright? (Sample item)", ["Supine AP", "Upright PA", "Lateral decubitus", "Axial"], 1, "Sample explanation: an upright PA projection is a standard baseline."),
  q("Procedures", "Extremities (sample)", "Intermediate", "Which statement best describes an AP oblique projection of a joint? (Sample item)", ["The limb is rotated to open overlapping structures", "The beam is angled 90 degrees", "The patient is prone", "The receptor is placed behind the patient's head"], 0, "Sample explanation: rotation helps separate overlapping anatomy."),
  q("Procedures", "Abdomen (sample)", "Advanced", "Why is an upright abdominal projection sometimes requested? (Sample item)", ["To show air-fluid levels", "To reduce exposure", "To avoid collimation", "To increase magnification"], 0, "Sample explanation: gravity separates air and fluid, showing levels."),
];

const questionDto = (item: SyntheticQuestion) => ({
  contentCategory: item.contentCategory,
  topic: item.topic,
  difficulty: item.difficulty,
  format: item.format,
  question: item.question,
  choices: item.choices,
});
export { questionDto as toQuestionDto };

export function attemptUuid(n: number) {
  return `5a0c0000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

export type SyntheticSummary = {
  attemptId: string;
  status: "ended";
  endReason: "learner_left" | "bank_exhausted" | "idle_timeout" | "source_changed";
  startedAt: string;
  finalizedAt: string;
  totalQuestions: number;
  answered: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracy: number;
};

function summary(n: number, daysAgo: number, answered: number, correct: number, reason: SyntheticSummary["endReason"] = "learner_left"): SyntheticSummary {
  const total = 10;
  return {
    attemptId: attemptUuid(n),
    status: "ended",
    endReason: reason,
    startedAt: isoDaysFromNow(-daysAgo, 15),
    finalizedAt: isoDaysFromNow(-daysAgo, 15).replace(/T15:12/, "T15:31"),
    totalQuestions: total,
    answered,
    correct,
    incorrect: answered - correct,
    unanswered: total - answered,
    accuracy: answered === 0 ? 0 : Math.round((correct / answered) * 10000) / 100,
  };
}

export const SYNTHETIC_HISTORY: SyntheticSummary[] = [
  summary(8, 1, 10, 8, "bank_exhausted"),
  summary(7, 2, 10, 7, "bank_exhausted"),
  summary(6, 4, 8, 5),
  summary(5, 5, 10, 9, "bank_exhausted"),
  summary(4, 8, 6, 3, "idle_timeout"),
  summary(3, 11, 10, 6, "bank_exhausted"),
  summary(2, 15, 4, 3),
  summary(1, 19, 10, 7, "bank_exhausted"),
];

export const SYNTHETIC_STATS = { sessions: 14, answered: 126, correct: 91, incorrect: 35 };

export function buildQuickResult(summaryValue: SyntheticSummary) {
  const seed = summaryValue.attemptId.charCodeAt(summaryValue.attemptId.length - 1);
  const items = Array.from({ length: summaryValue.totalQuestions }, (_, index) => {
    const question = SYNTHETIC_QUESTIONS[(index + seed) % SYNTHETIC_QUESTIONS.length];
    const base = { position: index + 1, question: questionDto(question) };
    if (index >= summaryValue.answered) return base;
    const isCorrect = index < summaryValue.correct;
    const wrong = (question.correct + 1) % question.choices.length;
    return {
      ...base,
      selectedChoiceIndex: isCorrect ? question.correct : wrong,
      correctChoiceIndex: question.correct,
      isCorrect,
      explanation: question.explanation,
    };
  });
  return { summary: summaryValue, items };
}

/* ---------- Mock Exam ---------- */

export const EXAM_TAXONOMIES = Object.keys(EXAM_ALLOCATIONS) as Array<keyof typeof EXAM_ALLOCATIONS>;

export type SyntheticExamItem = {
  number: number;
  stem: string;
  options: Array<{ id: string; text: string }>;
  responseType: "single" | "multi" | "ordered";
  selectionCount: number | null;
  taxonomy: keyof typeof EXAM_ALLOCATIONS;
  pilot: boolean;
  correctResponse: string | string[];
  explanation: string;
};

function buildExamItems(): SyntheticExamItem[] {
  const pilotNumbers = new Set<number>([229, 230]);
  for (let n = 8; n <= 224; n += 8) pilotNumbers.add(n);

  const scoredTaxonomies: Array<keyof typeof EXAM_ALLOCATIONS> = [];
  for (const taxonomy of EXAM_TAXONOMIES) {
    for (let i = 0; i < EXAM_ALLOCATIONS[taxonomy]; i += 1) scoredTaxonomies.push(taxonomy);
  }
  // Interleave deterministically so every domain appears throughout the exam.
  const interleaved = scoredTaxonomies
    .map((taxonomy, index) => ({ taxonomy, key: (index * 37) % scoredTaxonomies.length }))
    .sort((a, b) => a.key - b.key || a.taxonomy.localeCompare(b.taxonomy))
    .map(({ taxonomy }) => taxonomy);

  let scoredIndex = 0;
  let pilotIndex = 0;
  const items: SyntheticExamItem[] = [];
  for (let n = 1; n <= 230; n += 1) {
    const pilot = pilotNumbers.has(n);
    const taxonomy = pilot ? EXAM_TAXONOMIES[pilotIndex++ % EXAM_TAXONOMIES.length] : interleaved[scoredIndex++];
    const kind: SyntheticExamItem["responseType"] = n % 17 === 0 ? "ordered" : n % 11 === 0 ? "multi" : "single";
    const long = n % 9 === 0
      ? " This longer sample stem exists so layouts can be checked with multi-line question text, including wrapping on narrow screens and in dense panels."
      : "";
    const domain = taxonomy.split(" / ")[0];
    let options: Array<{ id: string; text: string }>;
    let correctResponse: string | string[];
    let selectionCount: number | null = null;
    if (kind === "single") {
      options = ["a", "b", "c", "d"].map((id, i) => ({ id, text: `Sample option ${i + 1} for item ${n}` }));
      correctResponse = ["a", "b", "c", "d"][n % 4];
    } else if (kind === "multi") {
      options = ["a", "b", "c", "d", "e"].map((id, i) => ({ id, text: `Sample choice ${i + 1} for item ${n}` }));
      correctResponse = [["a", "c"], ["b", "d"], ["c", "e"]][n % 3];
      selectionCount = 2;
    } else {
      const ids = ["a", "b", "c", "d"];
      options = ids.map((id, i) => ({ id, text: `Sample step ${i + 1} for item ${n}` }));
      const shift = n % 4;
      correctResponse = [...ids.slice(shift), ...ids.slice(0, shift)];
    }
    items.push({
      number: n,
      stem: `Sample item ${n} (${domain}): ${kind === "multi" ? "Select TWO responses." : kind === "ordered" ? "Place the steps in order." : "Select the best response."}${long}`,
      options,
      responseType: kind,
      selectionCount,
      taxonomy,
      pilot,
      correctResponse,
      explanation: `Sample explanation for item ${n}. Placeholder text only; not exam-verified.`,
    });
  }
  return items;
}

export const SYNTHETIC_EXAM_ITEMS: SyntheticExamItem[] = buildExamItems();

/** Deterministic "previous attempt" responses (~78% correct) used for the completed-result demo. */
export function completedExamResponses(): Map<number, string | string[] | null> {
  const responses = new Map<number, string | string[] | null>();
  for (const item of SYNTHETIC_EXAM_ITEMS) {
    if (item.pilot) { responses.set(item.number, item.correctResponse); continue; }
    const roll = (item.number * 7919) % 100;
    if (roll < 4) { responses.set(item.number, null); continue; }
    if (roll < 78) { responses.set(item.number, item.correctResponse); continue; }
    if (item.responseType === "single") {
      responses.set(item.number, item.correctResponse === "d" ? "a" : "d");
    } else if (item.responseType === "multi") {
      responses.set(item.number, ["a", "b"]);
    } else {
      responses.set(item.number, [...(item.correctResponse as string[])].reverse());
    }
  }
  return responses;
}
