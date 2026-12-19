import { Suspense } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorizeMockExamAccess, type MockExamAccessResult } from "@/lib/mock-exams/access";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { parseFinalizedMockExamResult } from "@/lib/mock-exams/results";
import { MockExamShell } from "../mock-exam-shell";
import { MockExamReview } from "./review";

async function ResultContent({ id }: { id?: string }) {
  if (!z.string().uuid().safeParse(id).success) redirect("/mock-exams");
  let profile: MockExamAccessResult;
  try { profile = await authorizeMockExamAccess(await createReadOnlyClient()); }
  catch { profile = { kind: "unavailable" }; }
  if (profile.kind === "unauthenticated") redirect("/login");
  if (profile.kind === "profile-incomplete") redirect("/profile/setup");
  if (profile.kind === "ineligible") return <MockExamShell><section className="mock-exam-panel"><h1>Results unavailable</h1><p role="alert">This account is not eligible to access mock exams.</p></section></MockExamShell>;
  if (profile.kind !== "authorized") return <MockExamShell><section className="mock-exam-panel"><h1>Results unavailable</h1><p role="alert">We could not verify your account. Try again.</p></section></MockExamShell>;

  let payload: unknown;
  let returnToAttempt = false;
  try {
    const supabase = await createReadOnlyClient();
    const { data, error } = await supabase.rpc("get_mock_exam_result", { p_attempt_id: id! });
    if (error) throw new Error("Result unavailable");
    returnToAttempt = typeof data === "object" && data !== null && "kind" in data && data.kind === "not_finalized";
    payload = data;
  } catch {
    return <MockExamShell><section className="mock-exam-panel"><h1>Results unavailable</h1><p role="alert">We could not load this attempt’s finalized result. Try again or return to Mock Exams.</p><a className="button button-secondary" href="/mock-exams">Return to Mock Exams</a></section></MockExamShell>;
  }
  if (returnToAttempt) redirect(`/mock-exams/attempt?id=${encodeURIComponent(id!)}`);
  const parsed = parseFinalizedMockExamResult(payload);
  if (!parsed) {
    return <MockExamShell><section className="mock-exam-panel"><h1>Results unavailable</h1><p role="alert">The stored result did not pass its integrity checks.</p></section></MockExamShell>;
  }
  return <MockExamShell><MockExamReview result={parsed} /></MockExamShell>;
}

async function ResultsPageContent({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const params = await searchParams;
  return <ResultContent id={params.id} />;
}

export default function MockExamResultsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return <Suspense fallback={<main className="loading-screen"><p role="status">Loading your results…</p></main>}>
    <ResultsPageContent searchParams={searchParams} />
  </Suspense>;
}
