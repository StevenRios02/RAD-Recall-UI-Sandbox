import { Suspense } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { activeExamPayloadSchema } from "@/lib/mock-exams/model";
import { authorizeMockExamAccess, type MockExamAccessResult } from "@/lib/mock-exams/access";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { MockExamShell } from "../mock-exam-shell";
import { MockExamSession } from "./session";

async function AttemptContent({ id }: { id?: string }) {
  if (!z.string().uuid().safeParse(id).success) redirect("/mock-exams");
  let profile: MockExamAccessResult;
  try { profile = await authorizeMockExamAccess(await createReadOnlyClient()); }
  catch { profile = { kind: "unavailable" }; }
  if (profile.kind === "unauthenticated") redirect("/login");
  if (profile.kind === "profile-incomplete") redirect("/profile/setup");
  if (profile.kind === "unconfirmed") return <MockExamShell><section className="mock-exam-panel"><h1>Confirm your email</h1><p>Confirm your email before starting an exam.</p></section></MockExamShell>;
  if (profile.kind === "ineligible") return <MockExamShell><section className="mock-exam-panel"><h1>Attempt unavailable</h1><p role="alert">This account is not eligible to access mock exams.</p></section></MockExamShell>;
  if (profile.kind !== "authorized") return <MockExamShell><section className="mock-exam-panel"><h1>Attempt unavailable</h1><p role="alert">We could not verify your account. Try again.</p></section></MockExamShell>;

  let payloadData: unknown;
  let finalized = false;
  try {
    const supabase = await createReadOnlyClient();
    const { data, error } = await supabase.rpc("load_mock_exam_attempt", { p_attempt_id: id! });
    if (error) throw new Error("Load failed");
    finalized = typeof data === "object" && data !== null && "kind" in data && data.kind === "finalized";
    payloadData = data;
    const parsed = activeExamPayloadSchema.safeParse(data);
    if (!finalized && (!parsed.success || parsed.data.attemptId !== id || parsed.data.items.some((item, index) => item.number !== index + 1))) {
      throw new Error("Attempt payload unavailable");
    }
  } catch {
    return <MockExamShell><section className="mock-exam-panel"><h1>Attempt unavailable</h1><p role="alert">This attempt could not be loaded. Return to Mock Exams and resume it there.</p><a className="button button-secondary" href="/mock-exams">Return to Mock Exams</a></section></MockExamShell>;
  }
  if (finalized) redirect(`/mock-exams/results?id=${encodeURIComponent(id!)}`);
  const active = activeExamPayloadSchema.parse(payloadData);
  return <MockExamShell><MockExamSession initial={active} /></MockExamShell>;
}

async function AttemptPageContent({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const params = await searchParams;
  return <AttemptContent id={params.id} />;
}

export default function MockExamAttemptPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return <Suspense fallback={<main className="loading-screen"><p role="status">Loading your saved attempt…</p></main>}>
    <AttemptPageContent searchParams={searchParams} />
  </Suspense>;
}
