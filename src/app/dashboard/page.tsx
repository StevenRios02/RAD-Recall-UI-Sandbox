import Link from "next/link";
import { redirect } from "next/navigation";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { readOwnProfile, type OwnProfileResult } from "@/lib/profile/profile-access";
import LogoutButton from "./logout-button";
import { examDateState } from "@/lib/profile/exam-date-state";
import { quickPracticeStatsSchema } from "@/lib/practice/quick-practice-protocol";
import { DashboardThemeBootstrap } from "./dashboard-theme-bootstrap";
import { DashboardAccount } from "./dashboard-account";
import { DashboardShell } from "./dashboard-shell";
import { DashboardView } from "./dashboard-view";

// Allow the authenticated page to wait for the session without prerendering a shared shell.
export const instant = false;

export default async function DashboardPage() {
  let result: OwnProfileResult;
  try {
    const supabase = await createReadOnlyClient();
    result = await readOwnProfile(supabase);
  } catch {
    result = { kind: "unavailable" };
  }

  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "missing") redirect("/profile/setup");

  if (result.kind === "unconfirmed") {
    return (
      <section aria-labelledby="dashboard-heading" className="space-y-4">
        <h1 id="dashboard-heading" className="text-3xl font-semibold">
          Confirm your email
        </h1>
        <p>Confirm your email before setting up or accessing your profile.</p>
        <Link href="/auth/resend-confirmation" className="underline underline-offset-4">
          Request a new confirmation link
        </Link>
        <LogoutButton />
      </section>
    );
  }

  if (result.kind === "unavailable") {
    return (
      <section aria-labelledby="dashboard-heading" className="space-y-4">
        <h1 id="dashboard-heading" className="text-3xl font-semibold">
          Profile temporarily unavailable
        </h1>
        <p role="alert">
          We could not check your account or profile. This does not mean
          your profile is missing.
        </p>
        <a href="/dashboard">Try again</a>
        <LogoutButton />
      </section>
    );
  }

  const exam = examDateState(
    result.profile.expectedExamDate,
    new Date().toISOString().slice(0, 10),
  );
  let quickPracticeStats = null;
  if (result.profile.accountSetupCompletedAt) {
    try {
      const { data, error } = await (await createReadOnlyClient()).rpc("get_quick_practice_stats");
      const parsed = quickPracticeStatsSchema.safeParse(data);
      if (!error && parsed.success) quickPracticeStats = parsed.data;
    } catch {
      // Saved practice history is optional dashboard content.
    }
  }

  return <DashboardShell active="dashboard" variant="dashboard" themeBootstrap={<DashboardThemeBootstrap />} userProfile={{ firstName: result.profile.firstName, activeModality: result.profile.activeModality }} topbarRight={
    <DashboardAccount profile={result.profile} />
  }>
    <DashboardView profile={result.profile} stats={quickPracticeStats} exam={exam} />
  </DashboardShell>;
}
