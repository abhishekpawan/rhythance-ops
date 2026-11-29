import type { PaginationLabels } from "../../components/Pagination";
import type { PaginationInfo } from "./list/clientListTypes";

/**
 * The words of the two pagination bars of the client list and the drafts list. `counted` is the number the "Showing"
 * line counts against: the list counts against all clients, the drafts list against the drafts that match its boxes.
 */
export function clientPaginationLabels(
  pagination: PaginationInfo,
  counted: number
): PaginationLabels {
  const { limit, page, total, totalFiltered, totalPages } = pagination;
  return {
    info: `Showing ${Math.min((page - 1) * limit + 1, counted)} to ${Math.min(
      page * limit,
      counted
    )} of ${counted} entries`,
    filteredInfo:
      totalFiltered !== total
        ? `(filtered from ${total} total entries)`
        : undefined,
    show: "Show:",
    perPage: "per page",
    pageInfo: `Page ${page} of ${totalPages}`,
    previous: "Previous",
    next: "Next",
    previousTitle: "Previous page",
    nextTitle: "Next page",
    goToPage: "Go to page",
  };
}
