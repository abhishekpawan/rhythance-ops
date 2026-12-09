import { authorizeExactRoles } from "../middleware/auth.js";

/**
 * The roles that may create or change a position or a position draft: the three the screens offer those to
 * (POSITION_CREATE_ROLES and POSITION_DRAFT_ROLES in client/src/constants/accessControl.ts). Change both together.
 * The super admin is an admin. The recruiter, bookkeeper, accountant manager and sales (who all count as "recruiter"
 * for authorizeRoles) are refused.
 */
export const POSITION_WRITE_ROLES = [
  "admin",
  "recruiter_manager",
  "recruiter_director",
];

export const authorizePositionWriters =
  authorizeExactRoles(POSITION_WRITE_ROLES);
