export type PracticeAnswerSelection = {
  sessionId: string;
  questionIndex: number;
  choiceIndex: number;
};

export function getSelectionForQuestion(
  selection: PracticeAnswerSelection | null,
  sessionId: string,
  questionIndex: number,
): number | null {
  if (!selection || selection.sessionId !== sessionId || selection.questionIndex !== questionIndex) {
    return null;
  }
  return selection.choiceIndex;
}
