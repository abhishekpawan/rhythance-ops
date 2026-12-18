import { DocumentRecord, JobSeekerProfile } from "../../../types/jobseeker";

// The list page's own types (moved out of JobSeekerManagement.tsx unchanged, R-9s; only `export` added).

// Extend the JobSeekerProfile type to include documents
export interface ExtendedJobSeekerProfile extends JobSeekerProfile {
  employeeId?: string;
  documents?: DocumentRecord[];
}

// the paging answer of the list: one type for the three jobseeker lists (inbox 179)
export type { JobseekerPaging as PaginationInfo } from "../jobseekerPaging";
