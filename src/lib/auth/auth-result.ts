export const authResultStates = [
  "confirmation-error",
  "callback-error",
  "rate-limited",
  "temporarily-unavailable",
] as const;

export type AuthResultState = (typeof authResultStates)[number];

const resultCopy: Record<AuthResultState, { title: string; message: string }> = {
  "confirmation-error": {
    title: "We couldn't confirm your email",
    message:
      "This link may be invalid or expired, or confirmation may be temporarily unavailable. Sign in if you have already confirmed your email, or request a new confirmation link.",
  },
  "callback-error": {
    title: "We couldn't complete sign-in from this link",
    message:
      "This link may be invalid or expired, or sign-in may be temporarily unavailable. You can sign in or create an account to continue.",
  },
  "rate-limited": {
    title: "Please wait before trying again",
    message:
      "There have been too many attempts. Wait a little while, then try again.",
  },
  "temporarily-unavailable": {
    title: "This service is temporarily unavailable",
    message:
      "Please try again later. If you already confirmed your email, you can try signing in.",
  },
};

export function getAuthResultCopy(
  value: unknown,
): { title: string; message: string } {
  if (
    typeof value === "string" &&
    authResultStates.includes(value as AuthResultState)
  ) {
    return resultCopy[value as AuthResultState];
  }

  return {
    title: "We couldn't complete that link",
    message:
      "The link may be invalid or expired, or the service may be temporarily unavailable. You can sign in or create an account to continue.",
  };
}

export function authResultLocation(origin: string, state: AuthResultState): URL {
  const destination = new URL("/auth/result", origin);
  destination.searchParams.set("state", state);
  return destination;
}
