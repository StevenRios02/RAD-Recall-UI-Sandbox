/**
 * DESIGN PACKAGE ONLY. A synthetic stand-in for the Supabase client.
 * It implements only the calls the UI makes (auth.getUser, profiles select,
 * rpc) and never opens a network connection. It must not be shipped.
 */
import "server-only";
import { mockRpc, store } from "@/lib/mock/backend";
import type { DesignState } from "@/lib/mock/design-state";
import { SYNTH_EMAIL, SYNTH_USER_ID, isoDaysFromNow, syntheticProfileRow } from "@/lib/mock/synthetic-data";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RpcReturn = { data: any; error: { code: string; message: string } | null };
type AuthError = { name: string; status: number; message: string };

function authResult(state: DesignState) {
  if (state === "logged-out" ) {
    const error: AuthError = { name: "AuthSessionMissingError", status: 400, message: "Auth session missing (synthetic)" };
    return { data: { user: null }, error };
  }
  if (state === "unavailable") {
    const error: AuthError = { name: "AuthRetryableFetchError", status: 503, message: "Synthetic outage" };
    return { data: { user: null }, error };
  }
  const profile = store().profile;
  return {
    data: {
      user: {
        id: SYNTH_USER_ID,
        email: SYNTH_EMAIL,
        email_confirmed_at: state === "unconfirmed" ? null : isoDaysFromNow(-40),
        is_anonymous: false,
        banned_until: null,
        user_metadata: { first_name: profile.first, last_name: profile.last },
      },
    },
    error: null,
  };
}

function profileRow(state: DesignState) {
  if (state === "unavailable") return { data: null, error: { code: "XX000", message: "Synthetic outage" } };
  if (state === "new-user") return { data: null, error: null };
  const profile = store().profile;
  return {
    data: {
      ...syntheticProfileRow({ first: profile.first, last: profile.last, exam: profile.exam }),
      account_setup_completed_at: state === "setup-incomplete" ? null : isoDaysFromNow(-38),
    },
    error: null,
  };
}

export function createMockClient(state: DesignState) {
  return {
    auth: {
      getUser: async () => authResult(state),
      signInWithPassword: async () => { throw new Error("Not available in the design package."); },
    },
    from(table: string) {
      if (table !== "profiles") throw new Error("Only the synthetic profiles table exists in the design package.");
      const chain = {
        select: (...columns: unknown[]) => { void columns; return chain; },
        eq: (...filter: unknown[]) => { void filter; return chain; },
        maybeSingle: async () => profileRow(state),
      };
      return chain;
    },
    // Like the real client's untyped rpc(), data is loosely typed; callers validate it with zod.
    rpc: async (name: string, args?: Record<string, unknown>): Promise<RpcReturn> => mockRpc(name, args, state),
  };
}

export type SupabaseClient = ReturnType<typeof createMockClient>;
