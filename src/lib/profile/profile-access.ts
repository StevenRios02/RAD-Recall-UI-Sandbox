import "server-only";

import type { SupabaseClient } from "@/lib/supabase/mock-client";
import { z } from "zod";
import { expectedExamDateSchema, profileCreationSchema } from "./profile-schema";

export type VerifiedProfileUser = {
  id: string;
};

export type ProfileAuthorization =
  | { kind: "authorized"; user: VerifiedProfileUser }
  | { kind: "unauthenticated" }
  | { kind: "unconfirmed" }
  | { kind: "unavailable" };

type InternalProfileAuthorization =
  | Exclude<ProfileAuthorization, { kind: "authorized" }>
  | {
      kind: "authorized";
      user: VerifiedProfileUser;
      setupDefaults: ProfileNameDefaults;
    };

function signupNameDefaults(metadata: unknown): ProfileNameDefaults {
  const values =
    typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)
      ? metadata as Record<string, unknown>
      : {};

  const firstName = profileCreationSchema.shape.firstName.safeParse(values.first_name);
  const lastName = profileCreationSchema.shape.lastName.safeParse(values.last_name);

  return {
    firstName: firstName.success ? firstName.data : "",
    lastName: lastName.success ? lastName.data : "",
  };
}

async function authorizeProfileAccessInternal(
  supabase: SupabaseClient,
): Promise<InternalProfileAuthorization> {
  try {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      // Only explicitly recognized missing/invalid sessions are auth failures.
      // Other provider failures remain unavailable, not "logged out".
      if (
        error.name === "AuthSessionMissingError" ||
        error.status === 401 ||
        error.status === 403
      ) {
        return { kind: "unauthenticated" };
      }
      return { kind: "unavailable" };
    }

    if (!data.user) return { kind: "unauthenticated" };
    if (!data.user.email_confirmed_at) return { kind: "unconfirmed" };

    return {
      kind: "authorized",
      user: { id: data.user.id },
      setupDefaults: signupNameDefaults(data.user.user_metadata),
    };
  } catch {
    return { kind: "unavailable" };
  }
}

export async function authorizeProfileAccess(
  supabase: SupabaseClient,
): Promise<ProfileAuthorization> {
  const result = await authorizeProfileAccessInternal(supabase);
  if (result.kind !== "authorized") return result;
  return { kind: "authorized", user: result.user };
}

const storedProfileSchema = z.object({
  id: z.string().uuid(),
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  expected_exam_date: expectedExamDateSchema.nullable(),
  account_setup_completed_at: z.string().datetime({ offset: true }).nullable(),
  active_modality: z.literal("Radiography"),
});

export type ProfileNameDefaults = {
  firstName: string;
  lastName: string;
};

export type ProfileDTO = ProfileNameDefaults & {
  expectedExamDate: string | null;
  accountSetupCompletedAt: string | null;
  activeModality: "Radiography";
};

export type OwnProfileResult =
  | { kind: "found"; profile: ProfileDTO }
  | { kind: "missing"; setupDefaults: ProfileNameDefaults }
  | { kind: "unauthenticated" }
  | { kind: "unconfirmed" }
  | { kind: "unavailable" };

// Intended only for server-side data access. UI imports must remain in
// Server Components; Client Components receive the narrow DTO instead.
export async function readOwnProfile(
  supabase: SupabaseClient,
): Promise<OwnProfileResult> {
  const authorization = await authorizeProfileAccessInternal(supabase);
  if (authorization.kind !== "authorized") return authorization;

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, expected_exam_date, account_setup_completed_at, active_modality")
      .eq("id", authorization.user.id)
      .maybeSingle();

    if (error) return { kind: "unavailable" };
    if (data === null) {
      return { kind: "missing", setupDefaults: authorization.setupDefaults };
    }

    const parsed = storedProfileSchema.safeParse(data);
    if (!parsed.success || parsed.data.id !== authorization.user.id) {
      return { kind: "unavailable" };
    }

    return {
      kind: "found",
      profile: {
        firstName: parsed.data.first_name,
        lastName: parsed.data.last_name,
        expectedExamDate: parsed.data.expected_exam_date,
        accountSetupCompletedAt: parsed.data.account_setup_completed_at,
        activeModality: parsed.data.active_modality,
      },
    };
  } catch {
    return { kind: "unavailable" };
  }
}
