import { JobSeekerProfile } from "../../../types/jobseeker";

// The list page's own types (moved out of SinWorkPermitManagement.tsx unchanged, R-9s; only `export` added).

// Extended interface to include the SIN and Work Permit fields
export interface SinWorkPermitProfile extends JobSeekerProfile {
  sinNumber?: string;
  sinExpiry?: string;
  workPermitUci?: string;
  workPermitExpiry?: string;
}

// the paging answer of the list: one type for the three jobseeker lists (inbox 179)
export type { JobseekerPaging as PaginationInfo } from "../jobseekerPaging";
