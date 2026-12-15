import type { AssignmentRecord } from "../../../services/api/position";

const STATUS_RANK: Record<string, number> = {
  active: 0,
  upcoming: 1,
  completed: 2,
  cancelled: 3,
};

/**
 * One card per person on the bulk timesheet page (inbox 154): a person assigned to the position twice was shown twice,
 * and the hours of both cards were added into one timesheet. Keeps the active assignment, else the upcoming one, else
 * the latest by start date; the order of the list is left to the caller.
 */
export function onePerJobseeker(
  assignments: AssignmentRecord[]
): AssignmentRecord[] {
  const kept = new Map<string, AssignmentRecord>();
  for (const assignment of assignments) {
    const key = assignment.jobseekerProfile?.id || assignment.candidate_id;
    const current = kept.get(key);
    if (!current || preferred(assignment, current)) kept.set(key, assignment);
  }
  const keep = new Set(kept.values());
  return assignments.filter((a) => keep.has(a));
}

function preferred(a: AssignmentRecord, b: AssignmentRecord): boolean {
  const rank = (x: AssignmentRecord) => STATUS_RANK[x.status] ?? 4;
  if (rank(a) !== rank(b)) return rank(a) < rank(b);
  return String(a.start_date || "") > String(b.start_date || "");
}
