import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import { syncAssignedJobseekers } from "../services/position.assignments.sync.js";

export const removeCandidate = async (req: Request, res: Response) => {
  try {
    const { id: positionId, candidateId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    // Get current position data with client info
    const { data: position, error: positionError } = await supabase
      .from("positions")
      .select(
        `
          id,
          client,
          title,
          position_code,
          start_date,
          end_date,
          city,
          province,
          employment_term,
          employment_type,
          position_category,
          experience,
          assigned_jobseekers
        `
      )
      .eq("id", positionId)
      .single();

    if (positionError || !position) {
      return res.status(404).json({ error: "Position not found" });
    }

    // Set full position object for email templates
    res.locals.position = position;

    // Store position data for activity logging
    res.locals.positionTitle = position.title;
    res.locals.positionCode = position.position_code;
    res.locals.clientId = position.client;
    // No assignment to res.locals.clientName here
    // No usage of position.client_name or position.number_of_positions in this route

    // Get candidate info
    const { data: candidate, error: candidateError } = await supabase
      .from("jobseeker_profiles")
      .select("first_name, last_name, email")
      .eq("user_id", candidateId)
      .single();

    if (candidateError || !candidate) {
      return res.status(404).json({ error: "Candidate not found" });
    }

    // Get client info
    const { data: client } = await supabase
      .from("clients")
      .select("id, company_name")
      .eq("id", position.client)
      .single();

    // Store data for activity logger & email notifier
    const candidateName =
      `${candidate.first_name} ${candidate.last_name}`.trim();
    res.locals.candidateName = candidateName;
    res.locals.candidateEmail = candidate.email;
    res.locals.positionTitle = position.title;
    res.locals.positionCode = position.position_code;
    res.locals.clientId = client?.id || null;
    res.locals.clientName = client?.company_name || null;

    // Check if there's an active or upcoming assignment for this position-candidate pair
    const { data: activeAssignment, error: assignmentCheckError } =
      await supabase
        .from("position_candidate_assignments")
        .select("id")
        .eq("position_id", positionId)
        .eq("candidate_id", candidateId)
        .in("status", ["active", "upcoming"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (assignmentCheckError) {
      console.error("Error checking assignment:", assignmentCheckError);
      return res.status(500).json({ error: "Failed to check assignment" });
    }

    if (!activeAssignment) {
      return res
        .status(400)
        .json({ error: "Candidate not assigned to this position" });
    }

    // Store assignment ID for activity logger
    res.locals.removedAssignmentId = activeAssignment.id;

    // Delete the assignment row completely
    const { error: deleteAssignmentError } = await supabase
      .from("position_candidate_assignments")
      .delete()
      .eq("id", activeAssignment.id);

    if (deleteAssignmentError) {
      console.error("Error deleting assignment:", deleteAssignmentError);
      return res.status(500).json({ error: "Failed to remove assignment" });
    }

    // Update the assigned_jobseekers array in positions table
    const remainingCandidateIds = await syncAssignedJobseekers(positionId);
    const updatedAssigned = remainingCandidateIds.filter(
      (id: string) => id !== candidateId
    );

    // Store remaining assigned count for activity logger
    res.locals.remainingAssigned = updatedAssigned.length;

    const { data: updatedPosition, error: updateError } = await supabase
      .from("positions")
      .update({ assigned_jobseekers: updatedAssigned })
      .eq("id", positionId)
      .select(
        `
          id,
          client,
          title,
          position_code,
          start_date,
          end_date,
          show_on_job_portal,
          client_manager,
          sales_manager,
          position_number,
          description,
          street_address,
          city,
          province,
          postal_code,
          employment_term,
          employment_type,
          position_category,
          experience,
          documents_required,
          payrate_type,
          number_of_positions,
          regular_pay_rate,
          markup,
          premium_pay_rate,
          bill_rate,
          overtime_enabled,
          overtime_hours,
          overtime_bill_rate,
          overtime_pay_rate,
          preferred_payment_method,
          terms,
          notes,
          assigned_to,
          proj_comp_date,
          task_time,
          assigned_jobseekers,
          is_draft,
          created_at,
          updated_at,
          created_by_user_id,
          updated_by_user_id
        `
      )
      .single();

    if (updateError) {
      console.error("Error updating position:", updateError);
      // Assignment was already deleted, but position update failed
      // This creates an inconsistent state, but we cannot easily rollback the deletion
      console.error(
        "Warning: Assignment was deleted but position update failed. Manual intervention may be required."
      );
      return res.status(500).json({ error: "Failed to remove candidate" });
    }

    return res.status(200).json({
      success: true,
      message: "Candidate removed successfully",
      assignedJobseekers: updatedAssigned,
      position: updatedPosition,
    });
  } catch (error) {
    console.error("Unexpected error removing candidate:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
