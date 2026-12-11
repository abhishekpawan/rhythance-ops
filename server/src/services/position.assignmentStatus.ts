// When an assignment's status has to move (R-8b step 6; the write that moves it is `setAssignmentStatus` in position.assignments.sync.ts). Four places decided this alike, each
// with its own copy: the active list of a position's assignments, the assigned-jobseekers sync, a jobseeker's assignments
// (with its counts) and the check before a new assignment. The rule: an assignment whose end date has passed is completed,
// and an upcoming one whose start date has come is active. The date cascade of a position's own dates
// (`position.assignments.sync.ts`, syncPositionAssignmentsDates) works the status out from both dates and stays as it is.
// Reads that write (inbox 138) are kept as they were: the callers still change the table while they read.
import { normalizeDateStr } from "./position.helpers.js";

/**
 * The status an assignment should now have, or null when it stays as it is. `today` is YYYY-MM-DD.
 * `expiredOnlyIfActive`: the jobseeker's own list completes only an *active* assignment whose end date has passed (an
 * upcoming one with both dates in the past becomes active there), where the other three complete it whatever its status.
 */
export function dueStatus(
  assignment: {
    status?: string | null;
    start_date?: string | null;
    end_date?: string | null;
  },
  today: string,
  options: { expiredOnlyIfActive?: boolean } = {}
): "completed" | "active" | null {
  const end = normalizeDateStr(assignment.end_date);
  const start = normalizeDateStr(assignment.start_date);
  const expired =
    end &&
    end < today &&
    (!options.expiredOnlyIfActive || assignment.status === "active");
  if (expired) return "completed";
  if (assignment.status === "upcoming" && start && start <= today)
    return "active";
  return null;
}
