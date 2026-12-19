// DESIGN PACKAGE ONLY (not a RAD Recall route). A plain index of preview states and routes
// so designers can reach every screen. It is deliberately unstyled; do not redesign it.
import { connection } from "next/server";
import { DESIGN_STATES, readDesignState } from "@/lib/mock/design-state";
import { COMPLETED_EXAM_ID, attemptUuid } from "@/lib/mock/synthetic-data";

// Dynamic by design: reads the preview-state cookie (same pattern as /dashboard).
export const instant = false;

const routes: Array<[string, string]> = [
  ["/", "Landing / waitlist"], ["/login", "Sign in"], ["/register", "Register (disabled in production)"],
  ["/auth/forgot-password", "Forgot password"], ["/auth/resend-confirmation", "Resend confirmation"],
  ["/auth/invite?token_hash=design-preview", "Invitation password setup"], ["/auth/recovery?token_hash=design-preview", "Password recovery"],
  ["/auth/result?state=confirmation-error", "Auth link result (confirmation-error)"], ["/auth/result?state=callback-error", "Auth link result (callback-error)"],
  ["/auth/result?state=rate-limited", "Auth link result (rate-limited)"], ["/auth/result?state=temporarily-unavailable", "Auth link result (unavailable)"],
  ["/profile", "PROFILE: edit profile + change password"], ["/profile/setup", "PROFILE: account setup"],
  ["/dashboard", "Dashboard"], ["/practice", "Practice"], ["/practice/quick", "Quick Practice session"],
  ["/practice/results", "Practice results history"], [`/practice/results?id=${attemptUuid(8)}`, "Practice result detail"],
  ["/practice/intake", "Intake Diagnostic (deferred: 404 as in source)"], ["/practice/session", "Legacy session (redirects)"],
  ["/mock-exams", "Mock Exams catalog"], ["/mock-exams/review", "Mock Exam restricted review"],
  [`/mock-exams/results?id=${COMPLETED_EXAM_ID}`, "Mock Exam results (sample completed attempt)"],
  ["/games", "Games catalog"], ["/games/meet-the-hand", "Game: Meet the Hand"], ["/privacy", "Privacy"],
];

export default async function DesignStatesPage() {
  await connection();
  const current = await readDesignState();
  return (
    <main style={{ maxWidth: 880, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif", lineHeight: 1.5 }}>
      <h1>RAD Recall design preview</h1>
      <p><strong>Synthetic data only.</strong> This page is not part of the RAD Recall application. Current state: <code>{current}</code></p>
      <h2>Account state</h2>
      <ul>{DESIGN_STATES.map((state) => (
        <li key={state.id}><a href={`/design-states/set?state=${state.id}`}>{state.id}</a> — {state.label}{state.id === current ? " (current)" : ""}</li>
      ))}</ul>
      <h2>Routes</h2>
      <ul>{routes.map(([href, label]) => <li key={href}><a href={href}>{href}</a> — {label}</li>)}</ul>
    </main>
  );
}
