import { supabase } from "./position.client.js";

/**
 * Another assignment of this person on this position that shares a day with [start, end] (no end date: open-ended),
 * cancelled ones aside. A second assignment over the same days showed the person twice on the bulk timesheet page and
 * added both cards' hours into one timesheet (inbox 154), so the assign route refuses it.
 */
export async function findOverlappingAssignment(
  positionId: string,
  candidateId: string,
  start: string,
  end: string | null
) {
  let query = supabase
    .from("position_candidate_assignments")
    .select("id, start_date, end_date, status")
    .eq("position_id", positionId)
    .eq("candidate_id", candidateId)
    .neq("status", "cancelled")
    .or(`end_date.is.null,end_date.gte.${start}`);
  if (end) query = query.lte("start_date", end);
  const { data, error } = await query
    .order("start_date", { ascending: true })
    .limit(1);
  return { overlap: data?.[0] ?? null, error };
}
