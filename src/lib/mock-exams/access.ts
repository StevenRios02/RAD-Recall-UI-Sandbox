import "server-only";

import type { SupabaseClient } from "@/lib/supabase/mock-client";
import { z } from "zod";

export type MockExamAccessResult =
  | { kind: "authorized"; userId: string }
  | { kind: "unauthenticated" }
  | { kind: "unconfirmed" }
  | { kind: "profile-incomplete" }
  | { kind: "ineligible" }
  | { kind: "unavailable" };

const userIdSchema = z.string().uuid();
const setupTimestampSchema = z.string().datetime({ offset: true });

/**
 * Mock Exam access is narrower than general account access. Keep this check
 * exam-specific so other profile and authentication flows retain their policy.
 */
export async function authorizeMockExamAccess(
  supabase: SupabaseClient,
): Promise<MockExamAccessResult> {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      if (
        error.name === "AuthSessionMissingError" ||
        error.status === 401 ||
        error.status === 403
      ) return { kind: "unauthenticated" };
      return { kind: "unavailable" };
    }

    const user = data.user;
    if (!user || !userIdSchema.safeParse(user.id).success) {
      return user ? { kind: "unavailable" } : { kind: "unauthenticated" };
    }
    if (!user.email_confirmed_at) return { kind: "unconfirmed" };

    // Do not trust user metadata. Supabase Auth omits banned_until for unbanned users.
    if (user.is_anonymous !== false) return { kind: "ineligible" };
    const bannedUntilValue: unknown = user.banned_until;
    if (bannedUntilValue !== undefined && bannedUntilValue !== null && bannedUntilValue !== "") {
      if (typeof bannedUntilValue !== "string") return { kind: "unavailable" };
      const bannedUntil = Date.parse(bannedUntilValue);
      if (!Number.isFinite(bannedUntil)) return { kind: "unavailable" };
      if (bannedUntil > Date.now()) return { kind: "ineligible" };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, account_setup_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) return { kind: "unavailable" };
    if (profile === null) return { kind: "profile-incomplete" };
    if (
      typeof profile !== "object" ||
      profile === null ||
      !userIdSchema.safeParse(profile.id).success ||
      profile.id !== user.id
    ) return { kind: "unavailable" };

    const completedAt = profile.account_setup_completed_at;
    if (completedAt === null) return { kind: "profile-incomplete" };
    if (typeof completedAt !== "string" || !setupTimestampSchema.safeParse(completedAt).success) {
      return { kind: "unavailable" };
    }

    return { kind: "authorized", userId: user.id };
  } catch {
    return { kind: "unavailable" };
  }
}
