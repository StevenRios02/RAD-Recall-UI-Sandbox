"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { activeAssessmentHref, activeAssessmentSchema, type ActiveAssessment } from "@/lib/assessments/active-assessment";

export function StartMockExamButton({ activeAttemptId, review = false }: { activeAttemptId: string | null; review?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeAssessment, setActiveAssessment] = useState<ActiveAssessment | null>(null);

  async function startOrResume() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setActiveAssessment(null);
    try {
      const response = await fetch("/api/mock-exams/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: review ? "reviewStart" : "start" }),
      });
      const payload = await response.json() as { data?: { attemptId?: unknown }; error?: string; activeAssessment?: unknown };
      if (!response.ok || typeof payload.data?.attemptId !== "string") {
        const parsedAssessment = activeAssessmentSchema.safeParse(payload.activeAssessment);
        if (response.status === 409 && parsedAssessment.success) setActiveAssessment(parsedAssessment.data);
        setError(payload.error ?? "The exam could not be started. Try again.");
        return;
      }
      router.push(`/mock-exams/attempt?id=${encodeURIComponent(payload.data.attemptId)}`);
    } catch {
      setError("Connection lost. No attempt was started. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mock-exam-start-wrap">
    <button type="button" className="button button-primary" onClick={startOrResume} disabled={busy}>
      {busy ? "Connecting…" : activeAttemptId ? "Resume active attempt" : review ? "Start restricted review" : "Start Mock Exam 1"}
      <span aria-hidden="true">→</span>
    </button>
    {error && <p role="alert" className="mock-exam-action-error">{error}</p>}
    {activeAssessment && <Link className="mock-exam-back" href={activeAssessmentHref(activeAssessment)}>Resume the active assessment →</Link>}
  </div>;
}
