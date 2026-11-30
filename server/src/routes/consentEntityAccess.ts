// Who may read the consent records of one person (GET /api/consent/entity-records/:consentableId, routes/consent.ts):
//   - staff (an account that passes authorizeRoles(["admin", "recruiter"])): any person, any type, every column;
//   - a jobseeker: only the records of their own jobseeker profile, without the signing token and the IP address;
//   - anyone else: refused.
// The decision is made before any consent query runs.
import type { Request } from "express";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hasAccessRole } from "../middleware/auth.js";

export type EntityRecordsAccess = "staff" | "own" | "denied";

/** The columns of a consent record a jobseeker never receives: the secret that signs the record, and where it was signed from. */
export const SIGNING_SECRETS = ["consent_token", "ip_address"] as const;

export const isStaff = (user: Request["user"] | undefined): boolean =>
  hasAccessRole(user, "admin") || hasAccessRole(user, "recruiter");

export const isJobseeker = (user: Request["user"] | undefined): boolean =>
  (user?.user_metadata as Record<string, unknown> | undefined)?.user_type ===
  "jobseeker";

/** Whether `user` may read the records of `consentableId` of type `consentableType`, and how much of them. */
export async function entityRecordsAccess(
  db: SupabaseClient,
  user: Request["user"] | undefined,
  consentableId: unknown,
  consentableType: unknown
): Promise<EntityRecordsAccess> {
  if (isStaff(user)) return "staff";
  if (!user?.id || !isJobseeker(user)) return "denied";
  if (consentableType !== "jobseeker_profile") return "denied";
  if (typeof consentableId !== "string" || !consentableId) return "denied";
  const { data, error } = await db
    .from("jobseeker_profiles")
    .select("id")
    .eq("id", consentableId)
    .eq("user_id", user.id)
    .limit(1);
  if (error || !data || data.length === 0) return "denied";
  return "own";
}

/** The records without the signing token and the IP address; every other field, and the order of the fields, as given. */
export function withoutSigningSecrets<T extends Record<string, unknown>>(
  records: readonly T[]
): Array<Omit<T, (typeof SIGNING_SECRETS)[number]>> {
  return records.map((record) => {
    const copy: Record<string, unknown> = { ...record };
    for (const key of SIGNING_SECRETS) delete copy[key];
    return copy as Omit<T, (typeof SIGNING_SECRETS)[number]>;
  });
}
