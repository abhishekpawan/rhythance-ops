import type { Dispatch, SetStateAction } from "react";

/**
 * What the jobseeker list, the SIN and work permit list and the drafts list answer with for paging: the shared fields
 * (`<Pagination>` reads them) and the number of rows the boxes match. Written once for the three screens (inbox 179).
 */
export interface JobseekerPaging {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/** The two changes of paging the three screens make: go to another page, or change the size (back to the first page). */
export function createPagingHandlers<T extends { page: number; limit: number }>(
  setPagination: Dispatch<SetStateAction<T>>
) {
  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  return { handlePageChange, handleLimitChange };
}
