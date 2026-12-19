"use client";

import { useRef, useState, type FormEvent } from "react";

export default function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || accepted) return;
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    submitting.current = true;
    setPending(true);
    setError("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/auth/recovery-request", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }), signal: controller.signal,
      });
      if (response.status !== 202) {
        setError(response.status === 429 ? "Too many attempts. Try again later." : "Password reset is temporarily unavailable.");
        return;
      }
      const result: unknown = await response.json();
      if (typeof result !== "object" || result === null || !("ok" in result) || result.ok !== true) {
        setError("Unable to confirm the request. Check your connection and try again.");
        return;
      }
      form.reset();
      setAccepted(true);
    } catch {
      setError("Unable to confirm the request. Check your connection and try again.");
    } finally {
      window.clearTimeout(timeout);
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending || accepted} className="space-y-5">
        <label className="block space-y-2 font-medium" htmlFor="recovery-request-email">Email
          <input id="recovery-request-email" name="email" type="email" autoComplete="email" maxLength={254} required className="glass-field" />
        </label>
        <button className="glass-action" type="submit">
          {pending ? "Sending…" : accepted ? "Request accepted" : "Send reset link"}
        </button>
      </fieldset>
      <p role="status" className="mt-4 text-sm">{pending ? "Sending request. Please wait." : accepted ? "If an account matches, a password reset link will be sent." : ""}</p>
      <p role="alert" className="mt-4 text-sm">{error}</p>
    </form>
  );
}
