import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import {
  setAssignmentStatus,
  syncAssignedJobseekers,
} from "../services/position.assignments.sync.js";
import { dueStatus } from "../services/position.assignmentStatus.js";
import { findOverlappingAssignment } from "../services/position.assignmentOverlap.js";
import {
  isCalendarDate,
  normalizeDateStr,
} from "../services/position.helpers.js";

export const assignCandidate = async (req: Request, res: Response) => {
  try {
    const { id: positionId } = req.params;
    const { candidateId, startDate, endDate } = req.body;
    const userId = req.user?.id;

    if (!candidateId) {
      return res.status(400).json({ error: "Candidate ID is required" });
    }

    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    // The assignment needs a start date that is a day on the calendar (a time after it is cut off); the end date may be
    // left out or empty (open-ended, stored as null)
    const cleanStartDate =
      typeof startDate === "string" ? normalizeDateStr(startDate) : undefined;
    if (!cleanStartDate) {
      return res.status(400).json({ error: "Start date is required" });
    }
    if (!isCalendarDate(cleanStartDate)) {
      return res.status(400).json({ error: "Start date is not a valid date" });
    }
    const cleanEndDate =
      typeof endDate === "string" ? normalizeDateStr(endDate) : undefined;
    if (
      (endDate !== undefined &&
        endDate !== null &&
        typeof endDate !== "string") ||
      (cleanEndDate !== undefined && !isCalendarDate(cleanEndDate))
    ) {
      return res.status(400).json({ error: "End date is not a valid date" });
    }

    // Get current position data
    const { data: position, error: positionError } = await supabase
      .from("positions")
      .select(
        `
          id,
          client,
          client_name,
          title,
          position_code,
          start_date,
          end_date,
          street_address,
          city,
          province,
          postal_code,
          employment_term,
          employment_type,
          position_category,
          experience,
          payrate_type,
          regular_pay_rate,
          premium_pay_rate,
          task_time,
          assigned_jobseekers,
          number_of_positions,
          is_subcategory
        `
      )
      .eq("id", positionId)
      .single();

    if (positionError || !position) {
      return res.status(404).json({ error: "Position not found" });
    }

    // Block assignment for subcategory positions
    if (position.is_subcategory) {
      return res.status(400).json({
        error:
          "Cannot assign jobseekers to subcategory positions. Subcategory positions are for invoicing purposes only.",
      });
    }

    // Set full position object for email templates
    res.locals.position = position;

    // Store position data for activity logging
    res.locals.positionTitle = position.title;
    res.locals.positionCode = position.position_code;
    res.locals.clientId = position.client;
    // No assignment to res.locals.clientName here
    // No usage of position.client_name or position.number_of_positions in this route

    // Get candidate name for activity logging
    const { data: candidateDetails } = await supabase
      .from("jobseeker_profiles")
      .select("first_name, last_name")
      .eq("user_id", candidateId)
      .maybeSingle();

    if (candidateDetails) {
      res.locals.candidateName = `${candidateDetails.first_name} ${candidateDetails.last_name}`;
    }

    // Check if candidate exists and get candidate name
    const { data: candidate, error: candidateError } = await supabase
      .from("jobseeker_profiles")
      .select("id, first_name, last_name")
      .eq("user_id", candidateId)
      .single();

    if (candidateError || !candidate) {
      return res.status(404).json({ error: "Candidate not found" });
    }

    // Store candidate name for activity logging
    res.locals.candidateName = `${candidate.first_name} ${candidate.last_name}`;

    // Check if there's already an active/upcoming assignment for this position-candidate pair
    const { data: existingAssignment, error: assignmentCheckError } =
      await supabase
        .from("position_candidate_assignments")
        .select("id, status, end_date")
        .eq("position_id", positionId)
        .eq("candidate_id", candidateId)
        .in("status", ["active", "upcoming"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (assignmentCheckError) {
      console.error(
        "Error checking existing assignment:",
        assignmentCheckError
      );
      return res
        .status(500)
        .json({ error: "Failed to check existing assignment" });
    }

    const today = new Date().toISOString().split("T")[0];

    if (existingAssignment) {
      if (dueStatus(existingAssignment, today) === "completed") {
        // Past assignment that was not yet marked completed; mark it completed and allow new assignment
        await setAssignmentStatus(existingAssignment.id, "completed");
      } else {
        return res
          .status(400)
          .json({ error: "Candidate already assigned to this position" });
      }
    }

    // The same person on the same position over the same days twice (inbox 154): refused
    const { overlap, error: overlapError } = await findOverlappingAssignment(
      positionId,
      candidateId,
      cleanStartDate,
      cleanEndDate ?? null
    );
    if (overlapError) {
      console.error("Error checking overlapping assignment:", overlapError);
      return res
        .status(500)
        .json({ error: "Failed to check existing assignment" });
    }
    if (overlap) {
      return res.status(400).json({
        error: "Candidate already assigned to this position for these dates",
        code: "ASSIGNMENT_OVERLAP",
      });
    }

    // Get current active assignments for this position (automatically cleans expired ones)
    const activeCandidateIds = await syncAssignedJobseekers(positionId);

    // Check if position has available slots
    if (activeCandidateIds.length >= (position.number_of_positions || 1)) {
      return res
        .status(400)
        .json({ error: "No available positions to assign" });
    }

    // Determine initial assignment status based on start_date
    const initialStatus = cleanStartDate > today ? "upcoming" : "active";

    // Create assignment record
    const { data: newAssignment, error: assignmentError } = await supabase
      .from("position_candidate_assignments")
      .insert({
        position_id: positionId,
        candidate_id: candidateId,
        start_date: cleanStartDate,
        end_date: cleanEndDate ?? null,
        status: initialStatus,
        created_by_user_id: userId,
        updated_by_user_id: userId,
      })
      .select()
      .single();

    if (assignmentError) {
      console.error("Error creating assignment:", assignmentError);
      return res.status(500).json({ error: "Failed to create assignment" });
    }

    // Store assignment for activity logging
    res.locals.newAssignment = newAssignment;

    // Update the assigned_jobseekers array in positions table for backward compatibility
    const updatedAssigned = Array.from(
      new Set([...activeCandidateIds, candidateId])
    );

    // Store total assigned count for activity logging
    res.locals.totalAssigned = updatedAssigned.length;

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
          premium_pay_rate,
          markup,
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
      // The assignment row was already made and stays (nothing is rolled back); only the position's own
      // assigned_jobseekers list was not written
      console.error(
        `Warning: assignment ${newAssignment.id} was created but the position's assigned jobseekers list was not updated. Manual intervention may be required.`
      );
      return res.status(500).json({ error: "Failed to assign candidate" });
    }

    return res.status(200).json({
      success: true,
      message: "Candidate assigned successfully",
      assignedJobseekers: updatedAssigned,
      position: updatedPosition,
      assignment: newAssignment,
    });
  } catch (error) {
    console.error("Unexpected error assigning candidate:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
