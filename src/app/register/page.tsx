import AccountThemeShell from "@/app/ui/account-theme-shell";
import Link from "next/link";
import RegisterForm from "./register-form";

export default function RegisterPage() {
  return (
    <AccountThemeShell><main className="account-page-main glass-panel">
      <h1 className="text-3xl font-semibold">Create an account</h1>
      <p className="mt-3 mb-8 text-sm">
        Register for RAD Recall. Email confirmation may be required.
      </p>
      <RegisterForm />
      <p className="mt-6 text-sm">
        Already have an account?{" "}
        <Link href="/login" className="underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </main></AccountThemeShell>
  );
}
