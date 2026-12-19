"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function failureMessage(status: number) {
  if (status === 400) return "Enter a valid email and password.";
  if (status === 401) return "Unable to sign in with those credentials.";
  if (status === 403) {
    return "Sign-in request was rejected. Check the app address and try again.";
  }
  if (status === 429) return "Too many attempts. Try again later.";
  return "Sign-in is temporarily unavailable. Try again.";
}

export default function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    submitting.current = true;
    setPending(true);
    setError("");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        setError(failureMessage(response.status));
        return;
      }

      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("ok" in result) ||
        result.ok !== true
      ) {
        setError("Sign-in is temporarily unavailable. Try again.");
        return;
      }

      form.reset();
      // Navigate after cookie updates, then refresh server-rendered UI.
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach sign-in. Check your connection and try again.");
    } finally {
      window.clearTimeout(timeout);
      submitting.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "glass-field";

  return (
    <form onSubmit={handleSubmit} aria-busy={pending}>
      <fieldset disabled={pending} className="space-y-5">
        <legend className="sr-only">Account credentials</legend>

        <div className="space-y-2">
          <label htmlFor="login-email" className="block font-medium">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="login-password" className="block font-medium">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={4096}
            required
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          className="glass-action"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </fieldset>

      <p role="status" className="sr-only">
        {pending ? "Signing in. Please wait." : ""}
      </p>
      <p role="alert" className="mt-4 text-sm">
        {error}
      </p>
      <nav aria-label="Password help" className="mt-5 flex flex-col gap-3 text-sm">
        <Link href="/auth/forgot-password" className="underline underline-offset-4">
          Forgot your password?
        </Link>
        <Link href="/auth/resend-confirmation" className="underline underline-offset-4">
          Resend confirmation email
        </Link>
      </nav>
    </form>
  );
}
