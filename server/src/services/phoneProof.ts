/**
 * The number an invited staff member proved with a code (inbox 169). `POST /api/auth/verify-otp` with the person's
 * own `userId` stores it in `app_metadata.verified_phone` (only the server writes app_metadata) when the account
 * may still pin its first number; `POST /api/auth/complete-onboarding` pins that number and nothing else, then
 * clears it.
 */
import { parseE164 } from "../utils/phoneNumber.js";
import { mayPinFirstNumber } from "./staffTwoFactor.js";

export const PROOF_KEY = "verified_phone";

interface UserLike {
  id: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
  invited_at?: string | null;
}

/** The number this account proved with a code and has not pinned yet, or null. */
export function provenPhone(user: UserLike): string | null {
  const proven = user.app_metadata?.[PROOF_KEY];
  return typeof proven === "string" && proven ? proven : null;
}

/** The part of an admin update that records the proof; empty for an account that may not pin a first number. */
export function proofUpdate(
  user: UserLike,
  phone: string
): { app_metadata?: Record<string, unknown> } {
  const e164 = parseE164(phone);
  return e164 && mayPinFirstNumber(user)
    ? { app_metadata: { [PROOF_KEY]: e164 } }
    : {};
}
