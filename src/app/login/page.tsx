import AccountThemeShell from "@/app/ui/account-theme-shell";
import Link from "next/link";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <AccountThemeShell><main className="account-page-main glass-panel">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <p className="mt-3 mb-8">
        Sign in to your RAD Recall account.
      </p>
      <LoginForm />
      <p className="mt-6 text-sm">
        New here?{" "}
        <Link href="/register" className="underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </main></AccountThemeShell>
  );
}
