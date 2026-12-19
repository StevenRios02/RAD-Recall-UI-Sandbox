"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { registrationSchema } from "@/lib/auth/registration-schema";

function failureMessage(status: number) {
  if (status === 400) {
    return "Unable to complete registration. Check your details and try again.";
  }
  if (status === 403) {
    return "Registration request was rejected. Check the app address and try again.";
  }
  if (status === 413) return "Registration request is too large.";
  if (status === 429) return "Too many attempts. Try again later.";
  return "Registration is temporarily unavailable. Try again later.";
}

export default function RegisterForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || accepted) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    setError("");

    const parsed = registrationSchema.safeParse({
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });

    if (!parsed.success) {
      setError(
        "Enter valid names, an email, and a password of at least 6 characters.",
      );
      return;
    }

    submitting.current = true;
    setPending(true);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch("/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status !== 202) {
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
        setError(
          "Unable to confirm the registration result. Check your email before trying again.",
        );
        return;
      }

      form.reset();
      setAccepted(true);
    } catch {
      setError(
        "Unable to confirm the registration result. Check your connection and email before trying again.",
      );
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
      <fieldset disabled={pending || accepted} className="space-y-5">
        <legend className="sr-only">Registration details</legend>

        <div className="space-y-2">
          <label htmlFor="register-first-name" className="block font-medium">
            First name
          </label>
          <input
            id="register-first-name"
            name="firstName"
            type="text"
            autoComplete="given-name"
            maxLength={100}
            required
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="register-last-name" className="block font-medium">
            Last name
          </label>
          <input
            id="register-last-name"
            name="lastName"
            type="text"
            autoComplete="family-name"
            maxLength={100}
            required
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="register-email" className="block font-medium">
            Email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="register-password" className="block font-medium">
            Password
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            maxLength={4096}
            aria-describedby="register-password-help"
            required
            className={inputClass}
          />
          <p id="register-password-help" className="text-sm">
            Use at least 6 characters.
          </p>
        </div>

        <button
          type="submit"
          className="glass-action"
        >
          {pending ? "Submitting…" : accepted ? "Request accepted" : "Create account"}
        </button>
      </fieldset>

      <p role="status" className="mt-4 text-sm">
        {pending
          ? "Submitting registration. Please wait."
          : accepted
            ? "Registration request accepted. If confirmation is required, check your email for next steps."
            : ""}
      </p>
      {accepted && <p className="mt-3 text-sm">
        Need a confirmation email?{" "}
        <Link href="/auth/resend-confirmation" className="underline underline-offset-4">
          Request a new link
        </Link>
      </p>}
      <p role="alert" className="mt-4 text-sm">
        {error}
      </p>
    </form>
  );
}
