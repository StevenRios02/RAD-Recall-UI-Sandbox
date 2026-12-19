"use client";

import Link from "next/link";
import AccountThemeShell from "@/app/ui/account-theme-shell";
import { useEffect, useRef, useState, type FormEvent } from "react";

function RecoveryContent() {
  const tokenHash = useRef<string | null>(null);
  const urlProcessed = useRef(false);
  const [linkChecked, setLinkChecked] = useState(false);
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  useEffect(() => {
    if (urlProcessed.current) return;
    urlProcessed.current = true;
    const url = new URL(window.location.href);
    const values = url.searchParams.getAll("token_hash");
    if (values.length === 1 && /^[A-Za-z0-9_-]{1,512}$/.test(values[0])) {
      tokenHash.current = values[0];
    }
    window.history.replaceState(window.history.state, "", "/auth/recovery");
    setLinkChecked(true);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || complete) return;
    const form = event.currentTarget;
    const password = String(new FormData(form).get("newPassword") ?? "");
    if (!linkChecked || !tokenHash.current || password.length < 6 || password.length > 4096) { setError("This reset link is invalid or expired. Request a new link."); return; }
    submitting.current = true; setPending(true); setError("");
    const controller = new AbortController(); const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/auth/recovery", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tokenHash: tokenHash.current, newPassword: password }), signal: controller.signal });
      if (response.status !== 200) { setError(response.status === 429 ? "Too many attempts. Request a new link later." : "This reset link is invalid or expired. Request a new link."); return; }
      const result: unknown = await response.json();
      if (typeof result !== "object" || result === null || !("ok" in result) || result.ok !== true) { setError("Unable to confirm the password update. Request a new link."); return; }
      form.reset(); setComplete(true);
    } catch { setError("Unable to confirm the password update. Request a new link."); }
    finally { window.clearTimeout(timeout); submitting.current = false; setPending(false); }
  }
  return <AccountThemeShell><main className="account-page-main glass-panel">
    <h1 className="text-3xl font-semibold">Set a new password</h1>
    <p className="mt-3 mb-8">Choose a new password for your account.</p>
    <form onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending || complete} className="space-y-5">
        <label className="block space-y-2 font-medium" htmlFor="recovery-password">New password
          <input id="recovery-password" name="newPassword" type="password" autoComplete="new-password" minLength={6} maxLength={4096} required className="glass-field" />
        </label>
        <button className="glass-action" type="submit">{pending ? "Updating…" : complete ? "Password updated" : "Update password"}</button>
      </fieldset>
      <p role="status" className="mt-4 text-sm">{pending ? "Updating password. Please wait." : complete ? "Your password was updated. You can sign in now." : ""}</p>
      {complete && <p className="mt-4"><Link className="underline" href="/login">Sign in to your account</Link></p>}
      <p role="alert" className="mt-4 text-sm">{error}</p>
    </form>
    <p className="mt-6"><Link className="underline" href="/auth/forgot-password">Request a new reset link</Link></p>
  </main></AccountThemeShell>;
}
export default function RecoveryPage() {
  return <RecoveryContent />;
}
