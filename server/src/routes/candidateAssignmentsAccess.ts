// Who may read the positions of one jobseeker (GET /api/positions/candidate/:candidateId/assignments, routes/positions.ts):
//   - staff (an account that passes authorizeRoles(["admin", "recruiter"])): any jobseeker, every field as before;
//   - a jobseeker: only their own id (the id in the address is the account's user id), and without the agency's money
//     fields of each position (what the position pays the agency, what the agency pays the jobseeker's side of it);
//   - anyone else: refused.
// The decision is made before any query runs. The role is read the way the rest of the server reads it
// (`hasAccessRole`, which looks at the role the sign-in put in app_metadata), never at the user's own metadata.
import type { Request } from "express";
import { hasAccessRole } from "../middleware/auth.js";

export type CandidateAssignmentsAccess = "staff" | "own" | "denied";

/** The fields of a position (as the answer names them) a jobseeker never receives: the pay rates, the bill rate, the markup. */
export const AGENCY_MONEY_FIELDS = [
  "regularPayRate",
  "premiumPayRate",
  "billRate",
  "markup",
  "overtimeBillRate",
  "overtimePayRate",
] as const;

/** Whether `user` may read the positions of the jobseeker whose user id is `candidateId`, and how much of them. */
export function candidateAssignmentsAccess(
  user: Request["user"] | undefined,
  candidateId: unknown
): CandidateAssignmentsAccess {
  if (hasAccessRole(user, "admin") || hasAccessRole(user, "recruiter"))
    return "staff";
  if (!user?.id || !hasAccessRole(user, "jobseeker")) return "denied";
  if (typeof candidateId !== "string" || candidateId !== user.id)
    return "denied";
  return "own";
}

/** The assignments with the agency's money fields taken out of each position; every other field, and the order, as given. */
export function withoutAgencyMoney<
  T extends { position?: Record<string, unknown> | null },
>(assignments: readonly T[]): T[] {
  return assignments.map((assignment) => {
    if (!assignment.position) return assignment;
    const position: Record<string, unknown> = { ...assignment.position };
    for (const key of AGENCY_MONEY_FIELDS) delete position[key];
    return { ...assignment, position };
  });
}
