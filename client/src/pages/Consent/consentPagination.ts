import type { PaginationLabels } from "../../components/Pagination";

/** What `GET /api/consent/documents` and `GET /api/consent/records/:documentId` answer with under `pagination`. */
export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

type Translate = (
  key: string,
  interpolations?: Record<string, string | number>
) => string;

/**
 * The words of the two pagination bars of the document list and of the record list of one document. The "Showing"
 * line counts the rows the filters match; when none match (and the page has loaded) it says so, and the "filtered
 * from" note names all of them. The page buttons' names ("Go to page 2") are given by `consentPageLabel`.
 */
export function consentPaginationLabels(
  t: Translate,
  pagination: PaginationInfo,
  loading: boolean
): PaginationLabels {
  const { limit, page, total, totalFiltered, totalPages } = pagination;
  return {
    info:
      !loading && totalFiltered === 0
        ? t("consent.pagination.noEntries")
        : t("pagination.showing", {
            start: Math.min((page - 1) * limit + 1, totalFiltered),
            end: Math.min(page * limit, totalFiltered),
            total: totalFiltered,
          }),
    filteredInfo:
      totalFiltered !== total
        ? t("pagination.filteredFromTotal", { total })
        : undefined,
    show: t("consent.pagination.show"),
    perPage: t("consent.pagination.perPage"),
    pageInfo: t("pagination.pageOf", { page, totalPages }),
    previous: t("consent.pagination.previous"),
    next: t("consent.pagination.next"),
    previousTitle: t("pagination.previousPage"),
    nextTitle: t("pagination.nextPage"),
  };
}

/** The name of a page button for a screen reader, "Go to page 2". */
export const consentPageLabel = (t: Translate) => (page: number) =>
  t("pagination.goToPage", { page });
