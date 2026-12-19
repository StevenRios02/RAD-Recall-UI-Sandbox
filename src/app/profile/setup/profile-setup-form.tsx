"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { profileCreationSchema } from "@/lib/profile/profile-schema";

function failureMessage(status: number) {
  if (status === 400) return "Check your names and exam date and try again.";
  if (status === 401) return "Your session could not be verified. Sign in again.";
  if (status === 403) {
    return "The request was not allowed. Check your email confirmation and app address.";
  }
  if (status === 404) return "Your profile was not found. Open the dashboard to continue setup.";
  if (status === 413) return "The request is too large.";
  if (status === 429) return "Too many attempts. Try again later.";
  return "Profile setup is temporarily unavailable. Try again later.";
}

type ProfileSetupFormProps = {
  initialNames?: {
    firstName: string;
    lastName: string;
    expectedExamDate?: string | null;
  };
  mode?: "create" | "edit";
};

export default function ProfileSetupForm({
  initialNames,
  mode = "create",
}: ProfileSetupFormProps = {}) {
  const router = useRouter();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || finished) return;

    setError("");
    setUncertain(false);

    const formData = new FormData(event.currentTarget);
    const parsed = profileCreationSchema.safeParse({
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      expectedExamDate: String(formData.get("expectedExamDate") ?? "") || null,
    });

    if (!parsed.success) {
      setError("Enter first and last names of 1–100 characters and a valid exam date, or leave the date blank.");
      return;
    }

    submitting.current = true;
    setPending(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch("/api/profile", {
        method: mode === "edit" ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status !== 200) {
        setError(failureMessage(response.status));
        return;
      }

      const result: unknown = await response.json();
      if (
        typeof result !== "object" || result === null ||
        !("ok" in result) || result.ok !== true
      ) {
        setUncertain(true);
        setError("We could not confirm the save. Your profile may already be saved. Check the dashboard before trying again.");
        return;
      }

      setFinished(true);
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setUncertain(true);
      setError("We could not confirm the save. Your profile may already be saved. Check the dashboard before trying again.");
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
      <fieldset disabled={pending || finished} className="space-y-5">
        <legend className="sr-only">Profile details</legend>
        <div className="space-y-2">
          <label htmlFor="profile-first-name" className="block font-medium">
            First name
          </label>
          <input
            id="profile-first-name" name="firstName" type="text"
            autoComplete="given-name" maxLength={100} required
            defaultValue={initialNames?.firstName ?? ""}
            aria-describedby={error ? "profile-error" : undefined}
            className={inputClass}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="profile-last-name" className="block font-medium">
            Last name
          </label>
          <input
            id="profile-last-name" name="lastName" type="text"
            autoComplete="family-name" maxLength={100} required
            defaultValue={initialNames?.lastName ?? ""}
            aria-describedby={error ? "profile-error" : undefined}
            className={inputClass}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="profile-exam-date" className="block font-medium">
            Expected exam date (optional)
          </label>
          <input
            id="profile-exam-date" name="expectedExamDate" type="date"
            min="0001-01-01" max="9999-12-31"
            defaultValue={initialNames?.expectedExamDate ?? ""}
            aria-describedby={
              error ? "profile-exam-date-help profile-error" : "profile-exam-date-help"
            }
            className={inputClass}
          />
          <p id="profile-exam-date-help" className="text-sm">
            Leave this blank if you have not scheduled your exam.
            You can update it later.
          </p>
        </div>
        <button
          type="submit"
          className="glass-action"
        >
          {pending ? "Saving…" : finished ? "Opening dashboard…" :
            mode === "edit" ? "Save profile changes" : "Save and complete account setup"}
        </button>
      </fieldset>
      <p role="status" className="mt-4 text-sm">
        {pending ? "Saving your profile. Please wait." :
          finished ? "Opening your dashboard." : ""}
      </p>
      <p id="profile-error" role="alert" className="mt-4 text-sm">{error}</p>
      {uncertain && (
        <p className="mt-4">
          <Link href="/dashboard" prefetch={false}>Check dashboard</Link>
        </p>
      )}
      {error && (
        <p className="mt-4">
          <Link href="/login" prefetch={false}>Sign in</Link>
        </p>
      )}
    </form>
  );
}
