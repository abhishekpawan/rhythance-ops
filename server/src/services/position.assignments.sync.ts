import { supabase } from "./position.client.js";
import { normalizeDateStr } from "./position.helpers.js";

// The three functions that keep a position's assigned_jobseekers list and its assignments' dates and statuses in step
// (the 028 date cascade is the last one). They talk to the database. Moved out of routes/positions.ts unchanged (R-8s).

/**
 * Helper function to sync assigned_jobseekers array with active assignments
 * from position_candidate_assignments table
 */
export async function syncAssignedJobseekers(
  positionId: string
): Promise<string[]> {
  try {
    const today = new Date().toISOString().split("T")[0];
    const { data: activeAssignments, error } = await supabase
      .from("position_candidate_assignments")
      .select("id, candidate_id, start_date, end_date, status")
      .eq("position_id", positionId)
      .in("status", ["active", "upcoming"]);

    if (error) {
      console.error("Error getting active assignments:", error);
      return [];
    }

    if (!activeAssignments || activeAssignments.length === 0) {
      return [];
    }

    const validCandidateIds: string[] = [];
    for (const assignment of activeAssignments) {
      const normEndDate = normalizeDateStr(assignment.end_date);
      const normStartDate = normalizeDateStr(assignment.start_date);

      if (normEndDate && normEndDate < today) {
        // Expired assignment - update status to completed in background
        void supabase
          .from("position_candidate_assignments")
          .update({ status: "completed", updated_at: new Date().toISOString() })
          .eq("id", assignment.id);
      } else if (
        assignment.status === "upcoming" &&
        normStartDate &&
        normStartDate <= today
      ) {
        // Upcoming assignment that has reached start date - promote to active
        void supabase
          .from("position_candidate_assignments")
          .update({ status: "active", updated_at: new Date().toISOString() })
          .eq("id", assignment.id);
        validCandidateIds.push(assignment.candidate_id);
      } else {
        validCandidateIds.push(assignment.candidate_id);
      }
    }

    return Array.from(new Set(validCandidateIds));
  } catch (error) {
    console.error("Error syncing assigned jobseekers:", error);
    return [];
  }
}

/**
 * Helper function to update position's assigned_jobseekers array based on active assignments
 */
export async function updatePositionAssignedJobseekers(
  positionId: string
): Promise<void> {
  try {
    const activeJobseekers = await syncAssignedJobseekers(positionId);

    await supabase
      .from("positions")
      .update({ assigned_jobseekers: activeJobseekers })
      .eq("id", positionId);
  } catch (error) {
    console.error("Error updating position assigned jobseekers:", error);
  }
}

/**
 * Helper function to sync assignment dates and statuses when a position's dates change.
 * If position's end_date is updated, cascade to all active/upcoming assignments.
 * If new end_date is in the past, update assignment status to 'completed'.
 */
export async function syncPositionAssignmentsDates(
  positionId: string,
  newStartDate?: string,
  newEndDate?: string
): Promise<void> {
  try {
    const today = new Date().toISOString().split("T")[0];

    // Fetch active or upcoming assignments for this position
    const { data: assignments, error: fetchErr } = await supabase
      .from("position_candidate_assignments")
      .select("id, start_date, end_date, status")
      .eq("position_id", positionId)
      .in("status", ["active", "upcoming"]);

    if (fetchErr) {
      console.error("Error fetching assignments for date sync:", fetchErr);
      return;
    }

    if (!assignments || assignments.length === 0) {
      return;
    }

    const cleanNewStartDate = normalizeDateStr(newStartDate);
    const cleanNewEndDate =
      newEndDate !== undefined ? normalizeDateStr(newEndDate) : undefined;

    for (const assignment of assignments) {
      const updatedStartDate =
        cleanNewStartDate || normalizeDateStr(assignment.start_date);
      const updatedEndDate =
        cleanNewEndDate !== undefined
          ? cleanNewEndDate
          : normalizeDateStr(assignment.end_date);

      let updatedStatus = assignment.status;
      if (updatedEndDate && updatedEndDate < today) {
        updatedStatus = "completed";
      } else if (updatedStartDate && updatedStartDate > today) {
        updatedStatus = "upcoming";
      } else if (
        updatedStartDate &&
        updatedStartDate <= today &&
        (!updatedEndDate || updatedEndDate >= today)
      ) {
        updatedStatus = "active";
      }

      const updatePayload: Record<string, any> = {
        updated_at: new Date().toISOString(),
        status: updatedStatus,
      };
      if (cleanNewStartDate) updatePayload.start_date = cleanNewStartDate;
      if (cleanNewEndDate !== undefined)
        updatePayload.end_date = cleanNewEndDate;

      const { error: updateErr } = await supabase
        .from("position_candidate_assignments")
        .update(updatePayload)
        .eq("id", assignment.id);

      if (updateErr) {
        console.error(
          `Error updating assignment ${assignment.id} dates:`,
          updateErr
        );
      }
    }

    // Refresh position's assigned_jobseekers array to keep only active candidates
    await updatePositionAssignedJobseekers(positionId);
  } catch (error) {
    console.error("Error syncing position assignment dates:", error);
  }
}
