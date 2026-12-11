import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import { dueStatus } from "../services/position.assignmentStatus.js";
import { setAssignmentStatus } from "../services/position.assignments.sync.js";

export const getPositionAssignments = async (req: Request, res: Response) => {
  try {
    const { id: positionId } = req.params;
    const { status, activeOnly } = req.query as {
      status?: string;
      activeOnly?: string;
    };

    const today = new Date().toISOString().split("T")[0];

    // Build assignments query for this position
    let assignmentsQuery = supabase
      .from("position_candidate_assignments")
      .select(
        `
          id,
          candidate_id,
          start_date,
          end_date,
          status,
          created_at,
          updated_at
        `
      )
      .eq("position_id", positionId)
      .order("created_at", { ascending: false });

    if (status) {
      assignmentsQuery = assignmentsQuery.eq("status", status);
    } else if (activeOnly === "true") {
      assignmentsQuery = assignmentsQuery.in("status", ["active", "upcoming"]);
    }

    const { data: rawAssignments, error } = await assignmentsQuery;

    if (error) {
      console.error("Error fetching assignments:", error);
      return res.status(500).json({ error: "Failed to fetch assignments" });
    }

    // Filter and sync expired assignments when activeOnly is true
    let assignments = rawAssignments || [];
    if (activeOnly === "true") {
      assignments = assignments.filter((assignment) => {
        const due = dueStatus(assignment, today);
        if (due) {
          // Expired: transition to completed in the background and leave it out; started upcoming: promote to active
          void setAssignmentStatus(assignment.id, due);
          if (due === "completed") return false;
          assignment.status = "active";
        }
        return (
          assignment.status === "active" || assignment.status === "upcoming"
        );
      });
    }

    // If no assignments, return empty array
    if (!assignments || assignments.length === 0) {
      return res.status(200).json({
        success: true,
        assignments: [],
      });
    }

    // Get candidate IDs to fetch jobseeker profiles
    const candidateIds = assignments.map(
      (assignment) => assignment.candidate_id
    );

    // Fetch jobseeker profiles for all candidates
    const { data: jobseekerProfiles, error: profilesError } = await supabase
      .from("jobseeker_profiles")
      .select(
        "id, user_id, first_name, last_name, email, mobile, employee_id, billing_email, payment_method, cash_deduction, sin_payroll_hours_cap, hst_gst, last_activity_at, created_at"
      )
      .in("user_id", candidateIds);

    if (profilesError) {
      console.error("Error fetching jobseeker profiles:", profilesError);
      return res
        .status(500)
        .json({ error: "Failed to fetch candidate profiles" });
    }

    // Create a map for quick lookup
    const profilesMap = new Map();
    if (jobseekerProfiles) {
      jobseekerProfiles.forEach((profile) => {
        profilesMap.set(profile.user_id, profile);
      });
    }

    // Combine assignments with jobseeker profile data
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const enrichedAssignments = assignments.map((assignment) => {
      const profile = profilesMap.get(assignment.candidate_id);
      const lastActivity = profile?.last_activity_at
        ? new Date(profile.last_activity_at)
        : profile?.created_at
          ? new Date(profile.created_at)
          : new Date();
      return {
        ...assignment,
        jobseekerProfile: profile
          ? {
              ...profile,
              jobseeker_profile_id: profile.id,
              employee_id: profile.employee_id,
              billing_email: profile.billing_email,
              is_inactive: lastActivity < sixtyDaysAgo,
            }
          : null,
      };
    });

    return res.status(200).json({
      success: true,
      assignments: enrichedAssignments,
    });
  } catch (error) {
    console.error("Unexpected error fetching assignments:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
