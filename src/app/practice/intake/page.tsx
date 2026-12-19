import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { LearnerShell } from "../../learner-shell";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { activeAssessmentHref } from "@/lib/assessments/active-assessment";
import { loadAuthorizedIntakeSelection } from "@/lib/practice/intake-delivery";
import { readPrivateIntakeQuestionPool } from "@/lib/practice/private-intake-bank";
import type { IntakeSelection } from "@/lib/practice/intake";
import { IntakeDiagnosticSession } from "./intake-diagnostic-session";
import { isIntakeAvailableInBeta } from "@/lib/practice/beta-availability";

export default function IntakeDiagnosticPage() {
  if (!isIntakeAvailableInBeta()) notFound();
  return (
    <LearnerShell active="practice">
      <Suspense fallback={<div className="page-stack" aria-busy="true"><p role="status">Loading your intake diagnostic…</p></div>}>
        <IntakeDiagnosticContent />
      </Suspense>
    </LearnerShell>
  );
}

async function IntakeDiagnosticContent() {
  await connection();
  let delivery: Awaited<ReturnType<typeof loadAuthorizedIntakeSelection>> | null = null;
  let sessionId: string | null = null;
  let sessionExpired = false;
  let blockedMode: "quick_practice" | "mock_exam" | "intake" | null = null;
  try {
    const userClient = await createReadOnlyClient();
    delivery = await loadAuthorizedIntakeSelection(userClient, readPrivateIntakeQuestionPool);
    if (delivery.kind === "ready") {
      const { data, error } = await userClient.rpc("register_intake_assessment");
      if (!error && data?.kind === "blocked"
        && z.enum(["quick_practice", "mock_exam", "intake"]).safeParse(data.activeMode).success) {
        blockedMode = data.activeMode;
      } else if (!error && data?.kind === "active" && z.string().uuid().safeParse(data.sessionId).success) {
        sessionId = data.sessionId;
      } else if (!error && data?.kind === "expired" && z.string().uuid().safeParse(data.sessionId).success) {
        sessionId = data.sessionId;
        sessionExpired = true;
      } else {
        delivery = { kind: "unavailable" };
      }
    }
  } catch {
    // Show a generic private-content failure without exposing server details.
  }
  if (delivery?.kind === "unauthenticated") redirect("/login");
  const selection: IntakeSelection | null = delivery?.kind === "ready" || delivery?.kind === "insufficient-content"
    ? delivery.selection
    : null;
  if (blockedMode) {
    return <div className="page-stack"><p className="page-eyebrow">PRACTICE · INTAKE DIAGNOSTIC</p><h1 className="page-title">Another assessment is in progress</h1><section className="practice-unavailable" role="alert"><p>Finish or explicitly end your current assessment before starting Intake.</p><Link className="button button-secondary" href={activeAssessmentHref({ mode: blockedMode })}>Resume current assessment</Link></section><Link href="/practice" className="quiet-link">← Back to Practice</Link></div>;
  }
  const sessionKey = `${sessionId ?? "unregistered"}:${sessionExpired ? "expired" : "active"}`;
  return <IntakeDiagnosticSession key={sessionKey} selection={selection} sessionId={sessionId} sessionExpiredOnLoad={sessionExpired} />;
}
