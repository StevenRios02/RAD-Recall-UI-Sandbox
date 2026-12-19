import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { authorizeMockExamAccess, type MockExamAccessResult } from "@/lib/mock-exams/access";
import { MockExamShell } from "./mock-exam-shell";
import { MockExamCatalogView } from "./catalog-view";

const overviewSchema = z.object({
  published: z.boolean(),
  revision: z.string().nullable(),
  effectiveDate: z.string(),
  durationSeconds: z.number().int().positive(),
  itemCount: z.number().int().positive(),
  scoredCount: z.number().int().positive(),
  activeAttemptId: z.string().uuid().nullable(),
  serverNow: z.string().datetime({ offset: true }),
});

async function MockExamsPageContent() {
  let account: MockExamAccessResult;
  try {
    account = await authorizeMockExamAccess(await createReadOnlyClient());
  } catch {
    account = { kind: "unavailable" };
  }
  if (account.kind === "unauthenticated") redirect("/login");
  if (account.kind === "profile-incomplete") redirect("/profile/setup");

  if (account.kind === "unconfirmed") {
    return <MockExamShell><section className="mock-exam-panel" aria-labelledby="mock-exam-title"><p className="page-eyebrow">MOCK EXAMS</p><h1 id="mock-exam-title">Confirm your email</h1><p>Confirm your email before accessing your learner account.</p><Link className="button button-secondary" href="/dashboard">Return to dashboard</Link></section></MockExamShell>;
  }
  if (account.kind === "ineligible") {
    return <MockExamShell><section className="mock-exam-panel" aria-labelledby="mock-exam-title"><p className="page-eyebrow">MOCK EXAMS</p><h1 id="mock-exam-title">Mock exams unavailable</h1><p role="alert">This account is not eligible to access mock exams.</p><Link className="button button-secondary" href="/dashboard">Return to dashboard</Link></section></MockExamShell>;
  }
  if (account.kind === "unavailable") {
    return <MockExamShell><section className="mock-exam-panel" aria-labelledby="mock-exam-title"><p className="page-eyebrow">MOCK EXAMS</p><h1 id="mock-exam-title">Mock exams are temporarily unavailable</h1><p role="alert">We could not verify your account just now. Try again in a moment.</p><Link className="button button-secondary" href="/mock-exams">Try again</Link></section></MockExamShell>;
  }

  let overview: z.infer<typeof overviewSchema>;
  try {
    const supabase = await createReadOnlyClient();
    const { data, error } = await supabase.rpc("get_mock_exam_overview");
    const parsed = overviewSchema.safeParse(data);
    if (error || !parsed.success) throw new Error("Overview unavailable");
    overview = parsed.data;
  } catch {
    return <MockExamShell><section className="mock-exam-panel" aria-labelledby="mock-exam-title"><p className="page-eyebrow">MOCK EXAMS</p><h1 id="mock-exam-title">Mock exams are temporarily unavailable</h1><p role="alert">We could not check for a published exam or an active attempt. Try again in a moment.</p><Link className="button button-secondary" href="/mock-exams">Try again</Link></section></MockExamShell>;
  }
  const canResumeOrStart = overview.published || overview.activeAttemptId !== null;
  let hasReviewAccess = false;
  try {
    const supabase = await createReadOnlyClient();
    const { data, error } = await supabase.rpc("get_mock_exam_review_overview");
    hasReviewAccess = !error && typeof data === "object" && data !== null && data.revision === "1.0.0";
  } catch {
    hasReviewAccess = false;
  }

  return (
    <MockExamShell>
      <MockExamCatalogView overview={overview} canResumeOrStart={canResumeOrStart} hasReviewAccess={hasReviewAccess} />
    </MockExamShell>
  );
}

export default function MockExamsPage() {
  return <Suspense fallback={<main className="loading-screen"><p role="status">Checking your account…</p></main>}>
    <MockExamsPageContent />
  </Suspense>;
}
