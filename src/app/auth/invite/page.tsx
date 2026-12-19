"use client";

import Link from "next/link";
import AccountThemeShell from "@/app/ui/account-theme-shell";
import { useEffect, useRef, useState, type FormEvent } from "react";

function InviteContent() {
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
    window.history.replaceState(window.history.state, "", "/auth/invite");
    setLinkChecked(true);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || complete) return;
    const form = event.currentTarget;
    const password = String(new FormData(form).get("newPassword") ?? "");
    if (!linkChecked || !tokenHash.current || password.length < 6 || password.length > 4096) { setError("This invitation link is invalid or expired. Contact RAD Recall support for a new invitation."); return; }
    submitting.current = true; setPending(true); setError("");
    const controller = new AbortController(); const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/auth/invite", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tokenHash: tokenHash.current, newPassword: password }), signal: controller.signal });
      if (response.status !== 200) { setError(response.status === 429 ? "Too many attempts. Try again later." : "This invitation link is invalid or expired. Contact RAD Recall support for a new invitation."); return; }
      const result: unknown = await response.json();
      if (typeof result !== "object" || result === null || !("ok" in result) || result.ok !== true) { setError("Unable to confirm the password setup. Please try again or contact support."); return; }
      form.reset(); setComplete(true);
    } catch { setError("Unable to confirm the password setup. Please try again or contact support."); }
    finally { window.clearTimeout(timeout); submitting.current = false; setPending(false); }
  }
  return <AccountThemeShell><main className="account-page-main glass-panel">
    <h1 className="text-3xl font-semibold">Set your password</h1>
    <p className="mt-3 mb-8">Choose a password to finish accepting your RAD Recall invitation.</p>
    <form onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending || complete} className="space-y-5">
        <label className="block space-y-2 font-medium" htmlFor="invite-password">Password
          <input id="invite-password" name="newPassword" type="password" autoComplete="new-password" minLength={6} maxLength={4096} required className="glass-field" />
        </label>
        <button className="glass-action" type="submit">{pending ? "Setting…" : complete ? "Password set" : "Set password"}</button>
      </fieldset>
      <p role="status" className="mt-4 text-sm">{pending ? "Setting password. Please wait." : complete ? "Your password is set. Sign in to continue." : ""}</p>
      {complete && <p className="mt-4"><Link className="underline" href="/login">Sign in to your account</Link></p>}
      <p role="alert" className="mt-4 text-sm">{error}</p>
    </form>
  </main></AccountThemeShell>;
}
export default function InvitePage() {
  return <InviteContent />;
}
