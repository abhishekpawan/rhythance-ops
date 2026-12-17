import { DocumentRecord, JobSeekerProfile } from "../../../types/jobseeker";

// The list page's own types (moved out of JobSeekerManagement.tsx unchanged, R-9s; only `export` added).

// Extend the JobSeekerProfile type to include documents
export interface ExtendedJobSeekerProfile extends JobSeekerProfile {
  employeeId?: string;
  documents?: DocumentRecord[];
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
