import AccountThemeShell from "@/app/ui/account-theme-shell";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createReadOnlyClient } from "@/lib/supabase/server";
import { readOwnProfile, type OwnProfileResult } from "@/lib/profile/profile-access";
import LogoutButton from "@/app/dashboard/logout-button";
import ProfileSetupForm from "./setup/profile-setup-form";
import PasswordChangeForm from "./password-change-form";

async function ProtectedProfileEditor() {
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
        <a href="/profile">Try again</a>
        <LogoutButton />
      </section>
    );
  }

  return (
    <section aria-labelledby="profile-heading" className="space-y-4">
      <h1 id="profile-heading" className="text-3xl font-semibold">
        Edit your profile
      </h1>
      <p>Review or edit the names you want saved to your account profile.</p>
      <p className="text-sm">
        This edits your names and optional exam date. Profile edits do not
        change your original account-setup completion timestamp. Legal
        acceptance remains separate and is deferred to pre-beta.
      </p>
      <ProfileSetupForm initialNames={result.profile} mode="edit" />
      <section aria-labelledby="password-change-heading" className="account-subsection glass-well">
        <h2 id="password-change-heading" className="text-2xl font-semibold">
          Change password
        </h2>
        <p>Enter your current password before choosing a new password.</p>
        <PasswordChangeForm />
      </section>
      <LogoutButton />
    </section>
  );
}

export default function ProfilePage() {
  return (
    <AccountThemeShell authenticated><main className="account-page-main account-page-main--wide glass-panel">
      <Suspense fallback={<p role="status">Checking your account and profile…</p>}>
        <ProtectedProfileEditor />
      </Suspense>
    </main></AccountThemeShell>
  );
}
