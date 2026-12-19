import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAuthResultCopy } from "@/lib/auth/auth-result";
import AccountThemeShell from "@/app/ui/account-theme-shell";

export const metadata: Metadata = {
  title: "Authentication link result | RAD Recall",
  referrer: "no-referrer",
};

type AuthResultPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function ResultContent({ searchParams }: AuthResultPageProps) {
  const params = await searchParams;
  const state = params.state;
  const safeState =
    Object.keys(params).length === 1 &&
    Object.hasOwn(params, "state") &&
    typeof state === "string"
      ? state
      : undefined;
  const { title, message } = getAuthResultCopy(safeState);

  return (
    <AccountThemeShell><main className="account-page-main glass-panel">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p role="alert" className="mt-4">
        {message}
      </p>
      <nav aria-label="Account links" className="mt-8 flex flex-col gap-4">
        <Link href="/login" className="underline underline-offset-4">
          Sign in
        </Link>
        <Link href="/register" className="underline underline-offset-4">
          Create an account
        </Link>
        {(safeState === "confirmation-error" || safeState === "callback-error") && (
          <Link href="/auth/resend-confirmation" className="underline underline-offset-4">
            Request a new confirmation link
          </Link>
        )}
      </nav>
    </main></AccountThemeShell>
  );
}

export default function AuthResultPage(props: AuthResultPageProps) {
  return (
    <Suspense
      fallback={
        <AccountThemeShell><main className="account-page-main glass-panel">
          <h1 className="text-3xl font-semibold">Checking your link</h1>
        </main></AccountThemeShell>
      }
    >
      <ResultContent searchParams={props.searchParams} />
    </Suspense>
  );
}
