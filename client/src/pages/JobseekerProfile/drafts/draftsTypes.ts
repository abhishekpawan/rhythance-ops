// The drafts list's own types (moved out of JobseekerDrafts.tsx unchanged, R-9s; only `export` added).

// Enhanced interface for JobseekerDraft to include creator/updater info
export interface JobseekerDraft {
  id: string;
  user_id: string;
  email?: string;
  title?: string;
  data: Record<string, unknown>;
  lastUpdated: string;
  createdAt: string;
  createdByUserId: string;
  updatedAt: string;
  updatedByUserId: string;
  creatorDetails?: {
    id: string;
    email?: string;
    name: string;
    userType: string;
    createdAt: string;
  } | null;
  updaterDetails?: {
    id: string;
    email?: string;
    name: string;
    userType: string;
    updatedAt: string;
  } | null;
}

// the paging answer of the list: one type for the three jobseeker lists (inbox 179)
export type { JobseekerPaging as PaginationInfo } from "../../JobseekerManagement/jobseekerPaging";
