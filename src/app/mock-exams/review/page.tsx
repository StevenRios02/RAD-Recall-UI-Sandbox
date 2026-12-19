import { Suspense } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorizeMockExamAccess } from "@/lib/mock-exams/access";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { MockExamShell } from "../mock-exam-shell";
import { StartMockExamButton } from "../start-button";

const reviewOverviewSchema = z.object({
  revision: z.literal("1.0.0"),
  effectiveDate: z.string(),
  durationSeconds: z.number().int().positive(),
  itemCount: z.number().int().positive(),
  scoredCount: z.number().int().positive(),
  activeAttemptId: z.string().uuid().nullable(),
  serverNow: z.string().datetime({ offset: true }),
});

async function ReviewContent() {
  let profile;
  try { profile = await authorizeMockExamAccess(await createReadOnlyClient()); }
  catch { profile = { kind: "unavailable" as const }; }
  if (profile.kind === "unauthenticated") redirect("/login");
  if (profile.kind === "profile-incomplete") redirect("/profile/setup");
  if (profile.kind === "unconfirmed") return <MockExamShell><section className="mock-exam-panel"><h1>Confirm your email</h1><p>Confirm your email before accessing Mock Exam review.</p></section></MockExamShell>;
  if (profile.kind === "ineligible") return <MockExamShell><section className="mock-exam-panel"><h1>Review access unavailable</h1><p role="alert">This account is not eligible to access mock exams.</p></section></MockExamShell>;
  if (profile.kind === "unavailable") return <MockExamShell><section className="mock-exam-panel"><h1>Review access unavailable</h1><p role="alert">We could not verify your account. Try again.</p></section></MockExamShell>;

  let overview: z.infer<typeof reviewOverviewSchema>;
  try {
    const supabase = await createReadOnlyClient();
    const { data, error } = await supabase.rpc("get_mock_exam_review_overview");
    const parsed = reviewOverviewSchema.safeParse(data);
    if (error || !parsed.success) throw new Error("Review unavailable");
    overview = parsed.data;
  } catch {
    return <MockExamShell><section className="mock-exam-panel" aria-labelledby="review-title">
      <p className="page-eyebrow">RESTRICTED CONTENT REVIEW</p><h1 id="review-title">Review access unavailable</h1>
      <p role="status">This account does not have an active review grant for Mock Exam 1 revision 1.0.0, or the draft is unavailable.</p>
      <a className="button button-secondary" href="/mock-exams">Return to Mock Exams</a>
    </section></MockExamShell>;
  }

  return <MockExamShell><section className="mock-exam-panel" aria-labelledby="review-title">
    <p className="page-eyebrow">RESTRICTED CONTENT REVIEW</p><h1 id="review-title">Mock Exam 1 · revision {overview.revision}</h1>
    <p>This draft review is available only while this account has an active reviewer grant. Starting the review creates a timed attempt. Results and answer explanations appear after submission.</p>
    <dl className="mock-exam-facts">
      <div><dt>Time limit</dt><dd>{Math.floor(overview.durationSeconds / 60)} minutes</dd></div>
      <div><dt>Items</dt><dd>{overview.itemCount} total, {overview.scoredCount} scored</dd></div>
      <div><dt>Effective date</dt><dd>{overview.effectiveDate}</dd></div>
    </dl>
    <StartMockExamButton activeAttemptId={overview.activeAttemptId} review />
    <p className="mock-exam-notice">This draft remains unpublished and is not available through the ordinary learner start flow.</p>
  </section></MockExamShell>;
}

export default function MockExamReviewPage() {
  return <Suspense fallback={<main className="loading-screen"><p role="status">Checking review authorization…</p></main>}><ReviewContent /></Suspense>;
}
