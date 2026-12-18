import { parseCalendarParts } from "../../utils/dateUtils";

// How a jobseeker's position (an assignment) is described on the profile view and on the jobseeker's own positions page:
// written twice before R-9b (inbox 178), the profile view's copy untranslated.

type Translate = (
  key: string,
  interpolations?: Record<string, string | number>
) => string;

/** How long an assignment runs, in days, months or years (the end defaults to today): "2 months", "7 mois". */
export function formatAssignmentDuration(
  startDate: string,
  endDate: string | undefined,
  t: Translate
): string {
  const startParts = parseCalendarParts(startDate);
  const endParts = parseCalendarParts(endDate);
  const start = startParts
    ? new Date(startParts.year, startParts.month - 1, startParts.day)
    : new Date();
  const end = endParts
    ? new Date(endParts.year, endParts.month - 1, endParts.day)
    : new Date();
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 30) {
    return diffDays === 1
      ? t("jobSeekerPositions.duration.days", { count: diffDays })
      : t("jobSeekerPositions.duration.days_plural", { count: diffDays });
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return months === 1
      ? t("jobSeekerPositions.duration.months", { count: months })
      : t("jobSeekerPositions.duration.months_plural", { count: months });
  } else {
    const years = Math.floor(diffDays / 365);
    return years === 1
      ? t("jobSeekerPositions.duration.years", { count: years })
      : t("jobSeekerPositions.duration.years_plural", { count: years });
  }
}

/** The class of an assignment's status badge: the backend's status mapped to the stylesheet's names. */
export function assignmentBadgeClass(assignment: { status?: string }): string {
  const statusMap: Record<string, string> = {
    active: "current",
    completed: "past",
    upcoming: "future",
  };
  const status = assignment.status ?? "";
  return `jsp-status-badge ${statusMap[status] || status}`;
}

/** The words of an assignment's status badge (a status the backend adds later is shown as it is). */
export function assignmentStatusText(
  assignment: { status?: string },
  t: Translate
): string {
  switch (assignment.status) {
    case "active":
      return t("jobSeekerPositions.status.active");
    case "completed":
      return t("jobSeekerPositions.status.completed");
    case "upcoming":
      return t("jobSeekerPositions.status.upcoming");
    default:
      return assignment.status || t("jobSeekerPositions.status.unknown");
  }
}
