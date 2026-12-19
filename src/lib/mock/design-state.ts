/**
 * DESIGN PACKAGE ONLY. Not authentication.
 * A plain cookie selects which synthetic learner state the preview renders.
 * It grants nothing: there is no real session, account or data behind it.
 */
import "server-only";
import { cookies } from "next/headers";

export const DESIGN_STATE_COOKIE = "rr-design-state";

export const DESIGN_STATES = [
  { id: "learner", label: "Signed-in learner, setup complete (default)" },
  { id: "setup-incomplete", label: "Signed-in learner, profile exists but setup not completed" },
  { id: "new-user", label: "Signed-in learner, no profile yet" },
  { id: "unconfirmed", label: "Signed-in, email not confirmed" },
  { id: "unavailable", label: "Account service unavailable (error states)" },
  { id: "logged-out", label: "Signed out" },
] as const;

export type DesignState = (typeof DESIGN_STATES)[number]["id"];

export function parseDesignState(value: string | undefined | null): DesignState {
  return DESIGN_STATES.some((state) => state.id === value) ? (value as DesignState) : "learner";
}

export async function readDesignState(): Promise<DesignState> {
  const store = await cookies();
  return parseDesignState(store.get(DESIGN_STATE_COOKIE)?.value);
}
