import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { authorizeMockExamAccess } from "@/lib/mock-exams/access";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { LearnerShell } from "../../learner-shell";
import { QuickPracticeSession } from "./quick-practice-session";
import styles from "../phase3-practice.module.css";

export default function QuickPracticePage() {
  return (
    <LearnerShell active="practice">
      <Suspense fallback={
        <div className={"page-stack " + styles.practicePage + " " + styles.sessionPage} aria-busy="true">
          <p className="page-eyebrow">PRACTICE · QUICK PRACTICE</p>
          <h1 className="page-title">Quick Practice</h1>
          <p role="status">Loading Quick Practice…</p>
        </div>
      }>
        <QuickPracticeContent />
      </Suspense>
    </LearnerShell>
  );
}

async function QuickPracticeContent() {
  let authorization;
  try {
    authorization = await authorizeMockExamAccess(await createReadOnlyClient());
  } catch (error) {
    unstable_rethrow(error);
    authorization = { kind: "unavailable" as const };
  }
  if (authorization.kind === "unauthenticated") redirect("/login");
  if (authorization.kind === "profile-incomplete") redirect("/profile/setup");
  if (authorization.kind !== "authorized") {
    return <section className={"practice-unavailable " + styles.practicePage + " " + styles.statusPanel} role="alert">
      <h1>Quick Practice unavailable</h1>
      <p>This account is not eligible to start a saved practice session.</p>
    </section>;
  }
  return <QuickPracticeSession />;
}
