"use client";

import { useRef, useState, type FormEvent } from "react";

function failureMessage(status: number) {
  if (status === 401) return "Unable to verify your account or current password.";
  if (status === 400) return "Unable to change your password. Check both fields and try again.";
  if (status === 413) return "The request is too large.";
  if (status === 429) return "Too many attempts. Try again later.";
  return "Password change is temporarily unavailable. Try again later.";
}

export default function PasswordChangeForm() {
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || complete) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    setError("");

    if (!currentPassword || currentPassword.length > 4096 ||
        newPassword.length < 6 || newPassword.length > 4096) {
      setError("Enter your current password and a new password of 6–4096 characters.");
      return;
    }

    submitting.current = true;
    setPending(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch("/api/auth/password-change", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
        signal: controller.signal,
      });

      if (response.status !== 200) {
        setError(failureMessage(response.status));
        return;
      }

      const result: unknown = await response.json();
      if (typeof result !== "object" || result === null ||
          !("ok" in result) || result.ok !== true) {
        setError("Unable to confirm the password change. Check your account before trying again.");
        return;
      }

      form.reset();
      setComplete(true);
    } catch {
      setError("Unable to confirm the password change. Check your account before trying again.");
    } finally {
      window.clearTimeout(timeout);
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={pending}>
      <fieldset disabled={pending || complete} className="space-y-5">
        <legend className="sr-only">Password change</legend>
        <div className="space-y-2">
          <label htmlFor="current-password" className="block font-medium">
            Current password
          </label>
          <input
            id="current-password" name="currentPassword" type="password"
            autoComplete="current-password" maxLength={4096} required
            className="glass-field"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="new-password" className="block font-medium">
            New password
          </label>
          <input
            id="new-password" name="newPassword" type="password"
            autoComplete="new-password" minLength={6} maxLength={4096} required
            className="glass-field"
          />
        </div>
        <button
          type="submit"
          className="glass-action"
        >
          {pending ? "Changing password…" : complete ? "Password changed" : "Change password"}
        </button>
      </fieldset>
      <p role="status" className="mt-4 text-sm">
        {pending ? "Changing your password. Please wait." :
          complete ? "Your password has been changed." : ""}
      </p>
      <p role="alert" className="mt-4 text-sm">{error}</p>
    </form>
  );
}
