import type { PaginationLabels } from "../../components/Pagination";
import type { PaginationInfo } from "./clientPaging";

type Translate = (
  key: string,
  interpolations?: Record<string, string | number>
) => string;

/**
 * The words of the two pagination bars of the client list and the drafts list. `counted` is the number the "Showing"
 * line counts against: the list counts against all clients, the drafts list against the drafts that match its boxes.
 * The page buttons' names ("Go to page 2") are given by the page (`pageLabel`).
 */
export function clientPaginationLabels(
  t: Translate,
  pagination: PaginationInfo,
  counted: number
): PaginationLabels {
  const { limit, page, total, totalFiltered, totalPages } = pagination;
  return {
    info: t("pagination.showing", {
      start: Math.min((page - 1) * limit + 1, counted),
      end: Math.min(page * limit, counted),
      total: counted,
    }),
    filteredInfo:
      totalFiltered !== total
        ? t("pagination.filteredFrom", { total })
        : undefined,
    show: t("pagination.show"),
    perPage: t("pagination.perPage"),
    pageInfo: t("pagination.pageOf", { page, totalPages }),
    previous: t("pagination.previous"),
    next: t("pagination.next"),
    previousTitle: t("pagination.previousPage"),
    nextTitle: t("pagination.nextPage"),
  };
}
