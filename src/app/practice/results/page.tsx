import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { authorizeMockExamAccess, type MockExamAccessResult } from "@/lib/mock-exams/access";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { quickPracticeResultSchema, quickPracticeStatsSchema, quickPracticeSummarySchema } from "@/lib/practice/quick-practice-protocol";
import { LearnerShell } from "../../learner-shell";
import styles from "../phase3-practice.module.css";
import { QuickPracticeResultDetail, QuickPracticeResultsHistory } from "./quick-practice-results-view";

function Unavailable({ title = "Practice results unavailable" }: { title?: string }) {
  return <LearnerShell active="practice"><section className={"practice-unavailable " + styles.practicePage + " " + styles.statusPanel}>
    <h1>{title}</h1><p role="alert">We could not verify your account or load saved results. Try again later.</p>
    <Link className="button button-secondary" href="/practice">Return to Practice</Link>
  </section></LearnerShell>;
}

async function ResultsContent({ id }: { id?: string }) {
  let access: MockExamAccessResult;
  try { access = await authorizeMockExamAccess(await createReadOnlyClient()); }
  catch { access = { kind: "unavailable" }; }
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "profile-incomplete") redirect("/profile/setup");
  if (access.kind !== "authorized") return <Unavailable />;

  let supabase;
  try { supabase = await createReadOnlyClient(); }
  catch { return <Unavailable />; }

  if (id !== undefined) {
    if (!z.string().uuid().safeParse(id).success) redirect("/practice/results");
    const { data, error } = await supabase.rpc("get_quick_practice_result", { p_attempt_id: id });
    const parsed = quickPracticeResultSchema.safeParse(data);
    if (error || !parsed.success) return <Unavailable title="Saved result unavailable" />;
    return <LearnerShell active="practice"><QuickPracticeResultDetail result={parsed.data} /></LearnerShell>;
  }

  const [{ data: historyData, error: historyError }, { data: statsData, error: statsError }] = await Promise.all([
    supabase.rpc("get_quick_practice_history", { p_limit: 50 }),
    supabase.rpc("get_quick_practice_stats"),
  ]);
  const history = z.array(quickPracticeSummarySchema).safeParse(historyData);
  const stats = quickPracticeStatsSchema.safeParse(statsData);
  if (historyError || statsError || !history.success || !stats.success) return <Unavailable />;

  return <LearnerShell active="practice"><QuickPracticeResultsHistory history={history.data} stats={stats.data} /></LearnerShell>;
}

async function ResultsPageContent({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const params = await searchParams;
  return <ResultsContent id={params.id} />;
}

export default function PracticeResultsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return <Suspense fallback={<main className="loading-screen"><p role="status">Loading saved results…</p></main>}>
    <ResultsPageContent searchParams={searchParams} />
  </Suspense>;
}
