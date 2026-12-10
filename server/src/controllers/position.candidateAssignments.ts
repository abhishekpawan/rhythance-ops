import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import { normalizeDateStr } from "../services/position.helpers.js";
import {
  candidateAssignmentsAccess,
  withoutAgencyMoney,
} from "../routes/candidateAssignmentsAccess.js";
import {
  formatCandidateAssignment,
  filterCandidateAssignments,
  sortCandidateAssignments,
  CANDIDATE_ASSIGNMENTS_SELECT,
} from "../services/position.candidateAssignments.js";

export const getCandidateAssignments = async (req: Request, res: Response) => {
  try {
    const { candidateId } = req.params;
    const {
      page = "1",
      limit = "10",
      status = "",
      startDate = "",
      endDate = "",
      search = "",
      employmentType = "",
      positionCategory = "",
    } = req.query as {
      page?: string;
      limit?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      search?: string;
      employmentType?: string;
      positionCategory?: string;
    };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // A jobseeker reads only their own positions, and without the agency's money fields (DEV-11, inbox 127)
    const access = candidateAssignmentsAccess(req.user, candidateId);
    if (access === "denied")
      return res.status(403).json({
        error: "Access denied",
        message: "A jobseeker can only see their own positions",
      });

    // Verify candidate exists and get basic info
    const { data: candidate, error: candidateError } = await supabase
      .from("jobseeker_profiles")
      .select("id, first_name, last_name, email")
      .eq("user_id", candidateId)
      .single();

    if (candidateError || !candidate) {
      return res.status(404).json({ error: "Candidate not found" });
    }

    // Get status counts for this candidate and lazily auto-update expired or upcoming statuses
    const today = new Date().toISOString().split("T")[0];
    const { data: statusRecords, error: statusCountError } = await supabase
      .from("position_candidate_assignments")
      .select("id, status, start_date, end_date")
      .eq("candidate_id", candidateId);

    if (statusCountError) {
      console.error("Error getting status counts:", statusCountError);
      return res.status(500).json({ error: "Failed to get status counts" });
    }

    // Calculate status counts, transitioning expired/started records
    const counts = {
      active: 0,
      completed: 0,
      upcoming: 0,
      total: statusRecords?.length || 0,
    };

    if (statusRecords) {
      for (const assignment of statusRecords) {
        const normEnd = normalizeDateStr(assignment.end_date);
        const normStart = normalizeDateStr(assignment.start_date);

        if (assignment.status === "active" && normEnd && normEnd < today) {
          void supabase
            .from("position_candidate_assignments")
            .update({
              status: "completed",
              updated_at: new Date().toISOString(),
            })
            .eq("id", assignment.id);
          assignment.status = "completed";
        } else if (
          assignment.status === "upcoming" &&
          normStart &&
          normStart <= today
        ) {
          void supabase
            .from("position_candidate_assignments")
            .update({
              status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("id", assignment.id);
          assignment.status = "active";
        }

        if (assignment.status === "active") {
          counts.active++;
        } else if (assignment.status === "completed") {
          counts.completed++;
        } else if (assignment.status === "upcoming") {
          counts.upcoming++;
        }
      }
    }

    // Build the base query for assignments with position details
    let baseQuery = supabase
      .from("position_candidate_assignments")
      .select(CANDIDATE_ASSIGNMENTS_SELECT)
      .eq("candidate_id", candidateId);

    // Apply assignment-level filters
    if (status && status !== "all") {
      baseQuery = baseQuery.eq("status", status);
    }

    if (startDate) {
      baseQuery = baseQuery.gte("start_date", startDate);
    }

    if (endDate) {
      baseQuery = baseQuery.lte("end_date", endDate);
    }

    // Get total count for pagination (before position filters)
    let countQuery = supabase
      .from("position_candidate_assignments")
      .select("*", { count: "exact", head: true })
      .eq("candidate_id", candidateId);

    // Apply same assignment-level filters to count query
    if (status && status !== "all") {
      countQuery = countQuery.eq("status", status);
    }

    if (startDate) {
      countQuery = countQuery.gte("start_date", startDate);
    }

    if (endDate) {
      countQuery = countQuery.lte("end_date", endDate);
    }

    const { count: totalCount, error: countError } = await countQuery;

    if (countError) {
      console.error("Error getting assignment count:", countError);
      return res.status(500).json({ error: "Failed to get assignment count" });
    }

    // Execute main query with pagination
    const { data: assignments, error } = await baseQuery
      .range(offset, offset + limitNum - 1)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching candidate assignments:", error);
      return res.status(500).json({ error: "Failed to fetch assignments" });
    }

    if (!assignments || assignments.length === 0) {
      return res.json({
        candidate: {
          id: candidate.id,
          firstName: candidate.first_name,
          lastName: candidate.last_name,
          email: candidate.email,
        },
        assignments: [],
        statusCounts: counts,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount || 0,
          totalPages: Math.ceil((totalCount || 0) / limitNum),
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    // Transform the response to match frontend expectations
    let formattedAssignments = assignments.map(formatCandidateAssignment);
    if (access === "own")
      formattedAssignments = withoutAgencyMoney(formattedAssignments);

    // Apply position-level filters (client-side on server for now since we need to join data)
    formattedAssignments = filterCandidateAssignments(formattedAssignments, {
      search,
      employmentType,
      positionCategory,
    });

    // Sort assignments: active first, then upcoming by start date, then completed last
    sortCandidateAssignments(formattedAssignments);

    // Calculate pagination metadata
    const totalPages = Math.ceil((totalCount || 0) / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    res.json({
      candidate: {
        id: candidate.id,
        firstName: candidate.first_name,
        lastName: candidate.last_name,
        email: candidate.email,
      },
      assignments: formattedAssignments,
      statusCounts: counts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount || 0,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching candidate assignments:", error);
    res.status(500).json({
      error:
        "An unexpected error occurred while fetching candidate assignments",
    });
  }
};
