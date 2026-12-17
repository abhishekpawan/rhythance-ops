import { JobSeekerProfile } from "../../../types/jobseeker";

// The list page's own types (moved out of SinWorkPermitManagement.tsx unchanged, R-9s; only `export` added).

// Extended interface to include the SIN and Work Permit fields
export interface SinWorkPermitProfile extends JobSeekerProfile {
  sinNumber?: string;
  sinExpiry?: string;
  workPermitUci?: string;
  workPermitExpiry?: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
