import AccountThemeShell from "@/app/ui/account-theme-shell";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { readOwnProfile, type OwnProfileResult } from "@/lib/profile/profile-access";
import LogoutButton from "@/app/dashboard/logout-button";
import ProfileSetupForm from "./profile-setup-form";

async function ProtectedProfileSetup() {
  let result: OwnProfileResult;
  try {
    const supabase = await createReadOnlyClient();
    result = await readOwnProfile(supabase);
  } catch {
    result = { kind: "unavailable" };
  }

  if (result.kind === "unauthenticated") redirect("/login");
  if (result.kind === "found" && result.profile.accountSetupCompletedAt) {
    redirect("/dashboard");
  }

  if (result.kind === "unconfirmed") {
    return (
      <section aria-labelledby="profile-heading" className="space-y-4">
        <h1 id="profile-heading" className="text-3xl font-semibold">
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
      <section aria-labelledby="profile-heading" className="space-y-4">
        <h1 id="profile-heading" className="text-3xl font-semibold">
          Profile temporarily unavailable
        </h1>
        <p role="alert">
          We could not check your account or profile. This does not mean
          your profile is missing.
        </p>
        <a href="/profile/setup">Try again</a>
        <LogoutButton />
      </section>
    );
  }

  const existingIncompleteProfile = result.kind === "found";
  const initialNames = result.kind === "found"
    ? result.profile
    : result.setupDefaults;

  return (
    <section aria-labelledby="profile-heading" className="space-y-4">
      <h1 id="profile-heading" className="text-3xl font-semibold">
          {existingIncompleteProfile
            ? "Complete your account setup"
            : "Set up your profile"}
      </h1>
      <p>Review the details saved to your account profile.</p>
      <p className="text-sm">
        Save your required names and optional exam date to complete this
        account setup step. Your initial active modality is Radiography.
        This does not record legal acceptance or grant access to future features.
      </p>
      <ProfileSetupForm initialNames={initialNames} />
      <LogoutButton />
    </section>
  );
}

export default function ProfileSetupPage() {
  return (
    <AccountThemeShell authenticated><main className="account-page-main account-page-main--wide glass-panel">
      <Suspense fallback={<p role="status">Checking your account and profile…</p>}>
        <ProtectedProfileSetup />
      </Suspense>
    </main></AccountThemeShell>
  );
}
