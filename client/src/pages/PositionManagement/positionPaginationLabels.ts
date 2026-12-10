import type { PaginationLabels } from "../../components/Pagination";
import type { PaginationInfo } from "./management/positionManagementTypes";

type Translate = (
  key: string,
  interpolations?: Record<string, string | number>
) => string;

/**
 * The words of the two pagination bars of the position list and the drafts list (the shared `Pagination` component adds no
 * text of its own). The two pages kept their own wording, so each has its own keys: the list's "Show:" carries its colon in
 * the text, the drafts' gets it here; the list has its own "Previous" and "Next", the drafts use the buttons'.
 * `page` is what the "Showing" line counts against: all positions or all drafts.
 */
export function positionPaginationLabels(
  t: Translate,
  pagination: PaginationInfo,
  page: "list" | "drafts"
): { labels: PaginationLabels; pageLabel: (n: number) => string } {
  const { limit, page: current, total, totalFiltered, totalPages } = pagination;
  const ns = page === "list" ? "positionManagement" : "positionDrafts";
  const filteredKey = page === "list" ? "filteredFrom" : "filtered";
  const show = t(`${ns}.pagination.show`);
  return {
    labels: {
      info: t(`${ns}.pagination.showing`, {
        start: Math.min((current - 1) * limit + 1, total),
        end: Math.min(current * limit, total),
        total,
      }),
      filteredInfo:
        totalFiltered !== total
          ? t(`${ns}.pagination.${filteredKey}`, { total })
          : undefined,
      show: page === "list" ? show : `${show}:`,
      perPage: t(`${ns}.pagination.perPage`),
      pageInfo: t(`${ns}.pagination.pageOf`, {
        current,
        total: totalPages,
      }),
      previous:
        page === "list"
          ? t("positionManagement.pagination.previous")
          : t("buttons.previous"),
      next:
        page === "list"
          ? t("positionManagement.pagination.next")
          : t("buttons.next"),
      previousTitle: t(`${ns}.pagination.previousPage`),
      nextTitle: t(`${ns}.pagination.nextPage`),
    },
    pageLabel: (n) => t(`${ns}.pagination.goToPage`, { page: n }),
  };
}
