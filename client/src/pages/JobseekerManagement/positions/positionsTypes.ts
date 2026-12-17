// The page's own types (moved out of JobSeekerPositions.tsx unchanged, R-9s; only `export` added).

export type PositionStatus = "current" | "past" | "future" | "all";

export interface FilterState {
  status: string;
  search: string;
  employmentType: string;
  positionCategory: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}
