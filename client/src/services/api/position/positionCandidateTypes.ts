import type { CandidateAssignment } from "./positionAssignmentTypes";
import type { PositionData } from "./positionTypes";

// Position Candidates API
export interface PositionCandidate {
  id: string;
  candidateId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  mobile?: string;
  bio?: string;
  experience?: string;
  weekendAvailability?: boolean;
  availability?: string;
  similarityScore: number;
  isAvailable: boolean;
  status: string;
}

export interface PositionCandidateFilters {
  page?: number;
  limit?: number;
  search?: string;
  nameFilter?: string;
  emailFilter?: string;
  phoneFilter?: string;
  experienceFilter?: string;
  availabilityFilter?: string;
  weekendAvailabilityFilter?: string;
  cityFilter?: string;
  provinceFilter?: string;
  onlyAvailable?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface PaginatedCandidateResponse {
  assignments: CandidateAssignment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface PaginatedCandidateResponse {
  candidates: PositionCandidate[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  positionId: string;
  position?: PositionData | null;
  filters?: PositionCandidateFilters;
}
