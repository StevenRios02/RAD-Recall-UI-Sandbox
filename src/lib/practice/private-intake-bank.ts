import "server-only";
import type { QuickPracticeQuestion } from "@/lib/practice/quick-session";

/**
 * DESIGN PACKAGE ONLY. The private Intake question store is not part of this
 * package. The Intake Diagnostic is deferred and its route renders 404 here
 * exactly as in the source application.
 */
export async function readPrivateIntakeQuestionPool(): Promise<QuickPracticeQuestion[]> {
  throw new Error("Private question content is not included in the design package.");
}
