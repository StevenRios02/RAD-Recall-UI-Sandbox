"use client";

import { useRef, useState, type FormEvent } from "react";
import styles from "./coming-soon.module.css";

type FormStatus = { kind: "idle" | "pending" | "success" | "error"; message: string };

const initialStatus: FormStatus = { kind: "idle", message: "" };

export function WaitlistForm() {
  const [status, setStatus] = useState<FormStatus>(initialStatus);
  const pending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const consent = data.get("consent") === "on";
    const company = String(data.get("company") ?? "");

    if (!consent) {
      setStatus({ kind: "error", message: "Please agree to the waitlist email updates to continue." });
      return;
    }
    if (!form.reportValidity()) return;

    pending.current = true;
    setStatus({ kind: "pending", message: "Joining the waitlist…" });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20_000);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent, company }),
        signal: controller.signal,
      });

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        throw new Error("unconfirmed");
      }

      if (
        !response.ok ||
        response.status !== 202 ||
        !result ||
        typeof result !== "object" ||
        !("ok" in result) ||
        result.ok !== true ||
        !("message" in result) ||
        typeof result.message !== "string"
      ) {
        throw new Error("unconfirmed");
      }

      form.reset();
      setStatus({ kind: "success", message: result.message });
    } catch {
      setStatus({
        kind: "error",
        message: "We couldn’t join you to the waitlist right now. Please try again later.",
      });
    } finally {
      window.clearTimeout(timeout);
      pending.current = false;
    }
  }

  const busy = status.kind === "pending";

  return (
    <form className={styles.form} onSubmit={submit} aria-busy={busy}>
      <div className={styles.field}>
        <label htmlFor="waitlist-email">Email address</label>
        <span className={styles.inputFrame}>
          <input
            className={styles.emailInput}
            id="waitlist-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            placeholder="you@example.com"
            required
            disabled={busy}
            aria-describedby="waitlist-consent-copy waitlist-message"
          />
        </span>
      </div>

      <div className={styles.consentRow}>
        <input
          id="waitlist-consent"
          name="consent"
          type="checkbox"
          required
          disabled={busy}
          aria-describedby="waitlist-consent-copy waitlist-message"
        />
        <label htmlFor="waitlist-consent">
          <span id="waitlist-consent-copy">
            I agree to receive occasional emails about the RAD Recall launch and
            waitlist, not unrelated promotions.
          </span>
        </label>
      </div>

      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor="waitlist-company">Company</label>
        <input
          id="waitlist-company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <button className={styles.submit} type="submit" disabled={busy}>
        {busy ? "Joining…" : "Join the waitlist"}
      </button>

      <p
        id="waitlist-message"
        className={`${styles.message} ${status.kind === "error" ? styles.error : ""} ${status.kind === "success" ? styles.success : ""}`}
        role={status.kind === "error" ? "alert" : "status"}
        aria-live={status.kind === "error" ? "assertive" : "polite"}
        aria-atomic="true"
      >
        {status.message}
      </p>
    </form>
  );
}
