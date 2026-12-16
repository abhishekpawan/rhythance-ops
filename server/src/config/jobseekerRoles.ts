/**
 * The roles that may create or change a jobseeker profile or a jobseeker draft: the four the screens offer Create
 * Profile, Edit, Drafts and SIN / Work Permit management to (JOBSEEKER_MANAGEMENT_CREATE_ROLES and
 * JOBSEEKER_DRAFT_ROLES in client/src/constants/accessControl.ts). Change both together. The super admin is an admin.
 */
export const JOBSEEKER_WRITE_ROLES = [
  "admin",
  "recruiter",
  "recruiter_manager",
  "recruiter_director",
];

/**
 * The roles that may read the jobseeker list and any profile, and use Update Status and Mark Active: the six the
 * screens offer those to (JOBSEEKER_LIST_ROLES in client/src/constants/accessControl.ts). Change both together.
 * Sales is not in it.
 */
export const JOBSEEKER_VIEW_ROLES = [
  "admin",
  "recruiter",
  "bookkeeper",
  "recruiter_manager",
  "accountant_manager",
  "recruiter_director",
];
