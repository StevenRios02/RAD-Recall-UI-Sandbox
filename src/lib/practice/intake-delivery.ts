import "server-only";

import type { SupabaseClient } from "@/lib/supabase/mock-client";
import { authorizeMockExamAccess } from "@/lib/mock-exams/access";
import { selectIntakeQuestions, type IntakeSelection } from "@/lib/practice/intake";
import type { QuickPracticeQuestion } from "@/lib/practice/quick-session";

export type IntakeDeliveryResult =
  | { kind: "ready"; selection: Extract<IntakeSelection, { available: true }> }
  | { kind: "insufficient-content"; selection: Extract<IntakeSelection, { available: false }> }
  | { kind: "unauthenticated" }
  | { kind: "restricted" }
  | { kind: "unavailable" };

/** Design package: no QA allowlist exists, so Intake is always restricted. */
function getQaUserIds(): Set<string> | null {
  return null;
}

/** Require common learner eligibility and the QA allowlist before privileged Storage access. */
export async function loadAuthorizedIntakeSelection(
  userClient: SupabaseClient,
  loadPool: () => Promise<QuickPracticeQuestion[]>,
): Promise<IntakeDeliveryResult> {
  try {
    const authorization = await authorizeMockExamAccess(userClient);
    if (authorization.kind === "unauthenticated") return { kind: "unauthenticated" };
    if (authorization.kind === "unavailable") return { kind: "unavailable" };
    if (authorization.kind !== "authorized") return { kind: "restricted" };

    const qaUserIds = getQaUserIds();
    if (!qaUserIds || !qaUserIds.has(authorization.userId.toLowerCase())) {
      return { kind: "restricted" };
    }

    const selection = selectIntakeQuestions(await loadPool());
    return selection.available
      ? { kind: "ready", selection }
      : { kind: "insufficient-content", selection };
  } catch {
    return { kind: "unavailable" };
  }
}
