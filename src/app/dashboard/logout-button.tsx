"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (submitting.current) return;

    submitting.current = true;
    setPending(true);
    setError("");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch("/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        setError("Unable to complete sign-out. Please try again.");
        return;
      }

      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("ok" in result) ||
        result.ok !== true
      ) {
        setError("Unable to confirm sign-out. Please try again.");
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setError(
        "Unable to confirm sign-out. Check your connection and try again.",
      );
    } finally {
      window.clearTimeout(timeout);
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        aria-busy={pending}
        className="rounded-md bg-foreground px-4 py-3 font-medium
          text-background focus-visible:outline-3
          focus-visible:outline-offset-4 focus-visible:outline-blue-600
          dark:focus-visible:outline-blue-400 disabled:opacity-60"
      >
        {pending ? "Signing out…" : "Sign out"}
      </button>

      <p role="status" className="sr-only">
        {pending ? "Signing out. Please wait." : ""}
      </p>
      <p role="alert" className="text-sm">
        {error}
      </p>
    </div>
  );
}
