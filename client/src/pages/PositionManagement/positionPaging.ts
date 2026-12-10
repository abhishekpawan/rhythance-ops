import type { Dispatch, SetStateAction } from "react";
import type { PaginationInfo as ListPaginationInfo } from "../../hooks/usePagination";

/**
 * What the position list, the drafts list and the matching list endpoints answer with for paging: the shared fields
 * (`<Pagination>` reads them) and the number of rows the boxes match. Written once for the three screens (inbox 143).
 */
export interface PaginationInfo extends ListPaginationInfo {
  totalFiltered: number;
}

/** The two changes of paging the list and drafts screens make: go to another page, or change the size (back to the first page). */
export function createPagingHandlers(
  setPagination: Dispatch<SetStateAction<PaginationInfo>>
) {
  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  return { handlePageChange, handleLimitChange };
}
