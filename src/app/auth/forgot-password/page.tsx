import AccountThemeShell from "@/app/ui/account-theme-shell";
import Link from "next/link";
import ForgotPasswordForm from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AccountThemeShell><main className="account-page-main glass-panel">
      <h1 className="text-3xl font-semibold">Reset your password</h1>
      <p className="mt-3 mb-8">Enter your email and we’ll send a reset link if an account matches.</p>
      <ForgotPasswordForm />
      <p className="mt-6"><Link className="underline" href="/login">Back to sign in</Link></p>
    </main></AccountThemeShell>
  );
}
