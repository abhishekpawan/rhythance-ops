import type { PaginationLabels } from "../../components/Pagination";

type Translate = (
  key: string,
  interpolations?: Record<string, string | number>
) => string;

interface Counts {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
}

/**
 * The words of the pagination bars of the jobseeker list, the SIN and work permit list and the drafts list (the shared
 * `Pagination` component adds no text of its own). The list and the SIN page have a whole sentence per line, with the numbers
 * inside; the drafts page writes its lines from single words, in the order English reads them.
 */
export function jobseekerPaginationLabels(
  t: Translate,
  pagination: Counts,
  page: "list" | "sin" | "drafts"
): { labels: PaginationLabels; pageLabel?: (n: number) => string } {
  const { limit, page: current, total, totalFiltered, totalPages } = pagination;
  const start = Math.min((current - 1) * limit + 1, total);
  const end = Math.min(current * limit, total);
  if (page === "drafts") {
    const p = (word: string) => t(`jobseekerDrafts.pagination.${word}`);
    return {
      labels: {
        info: `${p("showing")} ${start} ${p("to")} ${end} ${p("of")} ${total} ${p("entries")}`,
        filteredInfo:
          totalFiltered !== total
            ? `(${p("filteredFrom")} ${total} ${p("totalEntries")})`
            : undefined,
        show: p("show"),
        perPage: p("perPage"),
        pageInfo: `${p("page")} ${current} ${p("of")} ${totalPages}`,
        previous: p("previous"),
        next: p("next"),
        previousTitle: p("previousPage"),
        nextTitle: p("nextPage"),
        goToPage: p("goToPage"),
      },
    };
  }
  const ns =
    page === "list"
      ? "jobseekerManagement.pagination"
      : "sinWorkPermitManagement.pagination";
  return {
    labels: {
      info: t(`${ns}.showing`, { start, end, total }),
      filteredInfo:
        totalFiltered !== total
          ? t(`${ns}.filteredFrom`, { total })
          : undefined,
      show: t(`${ns}.show`),
      perPage: t(`${ns}.perPage`),
      pageInfo: t(`${ns}.pageOf`, { current, total: totalPages }),
      previous: t(`${ns}.previous`),
      next: t(`${ns}.next`),
      previousTitle: t(`${ns}.previousPage`),
      nextTitle: t(`${ns}.nextPage`),
    },
    pageLabel: (n) => t(`${ns}.goToPage`, { page: n }),
  };
}
