export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface AssignedJobseeker {
  id: string;
  userId: string;
  name: string;
  email: string;
  mobile?: string;
  similarityScore?: number;
}
