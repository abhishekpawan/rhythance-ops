/**
 * The roles that may create or change a client or a client draft: the four the screens offer those to
 * (CLIENT_CREATE_ROLES and CLIENT_DRAFT_ROLES in client/src/constants/accessControl.ts). Change both together.
 */
export const CLIENT_WRITE_ROLES = [
  "admin",
  "recruiter_manager",
  "accountant_manager",
  "recruiter_director",
];
