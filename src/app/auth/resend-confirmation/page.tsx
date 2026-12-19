import AccountThemeShell from "@/app/ui/account-theme-shell";
import Link from "next/link";
import ResendConfirmationForm from "./resend-confirmation-form";

export default function ResendConfirmationPage() {
  return (
    <AccountThemeShell><main className="account-page-main glass-panel">
      <h1 className="text-3xl font-semibold">Resend confirmation email</h1>
      <p className="mt-3 mb-8">Enter your email and we’ll send a confirmation link if one is available.</p>
      <ResendConfirmationForm />
      <p className="mt-6"><Link className="underline" href="/login">Back to sign in</Link></p>
    </main></AccountThemeShell>
  );
}
