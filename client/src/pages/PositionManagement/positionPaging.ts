import type { PaginationInfo as ListPaginationInfo } from "../../hooks/usePagination";

/**
 * What the position list, the drafts list and the matching list endpoints answer with for paging: the shared fields
 * (`<Pagination>` reads them) and the number of rows the boxes match. Written once for the three screens (inbox 143).
 */
export interface PaginationInfo extends ListPaginationInfo {
  totalFiltered: number;
}
