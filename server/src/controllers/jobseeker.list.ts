import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import type {
  DbJobseekerProfileListView,
  JobSeekerProfile,
} from "../services/jobseeker.types.js";
import { applyFilters } from "../services/jobseeker.filters.js";
import { extractLocation, formatName } from "../services/jobseeker.helpers.js";

/**
 * @route GET /api/jobseekers
 * @desc Get all jobseeker profiles (simplified view) with server-side pagination and filtering
 * @access Private (Admin, Recruiter)
 */
export const listJobseekers = async (req: Request, res: Response) => {
  try {
    // Extract pagination and filter parameters from query
    const {
      page = "1",
      limit = "10",
      search = "",
      nameFilter = "",
      emailFilter = "",
      phoneFilter = "",
      locationFilter = "",
      experienceFilter = "",
      statusFilter = "",
      employeeIdFilter = "",
      creatorFilter = "",
      updaterFilter = "",
      dateFilter = "",
      createdDateFilter = "",
      sinNumberFilter = "",
      sinExpiryFilter = "",
      workPermitUciFilter = "",
      workPermitExpiryFilter = "",
      sinExpiryStatusFilter = "",
      workPermitExpiryStatusFilter = "",
    } = req.query as {
      page?: string;
      limit?: string;
      search?: string;
      nameFilter?: string;
      emailFilter?: string;
      phoneFilter?: string;
      locationFilter?: string;
      experienceFilter?: string;
      statusFilter?: string;
      employeeIdFilter?: string;
      creatorFilter?: string;
      updaterFilter?: string;
      dateFilter?: string;
      createdDateFilter?: string;
      sinNumberFilter?: string;
      sinExpiryFilter?: string;
      workPermitUciFilter?: string;
      workPermitExpiryFilter?: string;
      sinExpiryStatusFilter?: string;
      workPermitExpiryStatusFilter?: string;
    };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Build the base query with all necessary fields
    let baseQuery = supabaseAdmin.from("jobseeker_profiles").select(`
        id, 
        user_id, 
        first_name, 
        last_name, 
        email, 
        verification_status, 
        created_at, 
        city, 
        province, 
        experience, 
        mobile, 
        employee_id,
        created_by_user_id,
        updated_by_user_id,
        updated_at,
        sin_number,
        sin_expiry,
        work_permit_uci,
        work_permit_expiry,
        billing_email,
        last_activity_at,
        payment_method,
        cash_deduction,
        sin_payroll_hours_cap,
        hst_gst
      `);

    // Apply all filters at database level
    baseQuery = applyFilters(baseQuery, {
      search,
      nameFilter,
      emailFilter,
      phoneFilter,
      locationFilter,
      experienceFilter,
      statusFilter,
      employeeIdFilter,
      creatorFilter,
      updaterFilter,
      dateFilter,
      createdDateFilter,
      sinNumberFilter,
      sinExpiryFilter,
      workPermitUciFilter,
      workPermitExpiryFilter,
      sinExpiryStatusFilter,
      workPermitExpiryStatusFilter,
    });

    // Get total count (unfiltered)
    const { count: totalCount, error: countError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .select("*", { count: "exact", head: true });

    if (countError) {
      console.error("Error getting total count:", countError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of profiles" });
    }

    // Get filtered count
    let countQuery = supabaseAdmin
      .from("jobseeker_profiles")
      .select("*", { count: "exact", head: true });

    countQuery = applyFilters(countQuery, {
      search,
      nameFilter,
      emailFilter,
      phoneFilter,
      locationFilter,
      experienceFilter,
      statusFilter,
      employeeIdFilter,
      creatorFilter,
      updaterFilter,
      dateFilter,
      createdDateFilter,
      sinNumberFilter,
      sinExpiryFilter,
      workPermitUciFilter,
      workPermitExpiryFilter,
      sinExpiryStatusFilter,
      workPermitExpiryStatusFilter,
    });

    const { count: filteredCount, error: filteredCountError } =
      await countQuery;

    if (filteredCountError) {
      console.error("Error getting filtered count:", filteredCountError);
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of profiles" });
    }

    // Apply pagination and execute main query
    const { data: dbProfiles, error } = await baseQuery
      .range(offset, offset + limitNum - 1)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching from jobseeker_profiles:", error);
      return res
        .status(500)
        .json({ error: "Failed to fetch jobseeker profiles from database" });
    }

    if (!dbProfiles || dbProfiles.length === 0) {
      return res.json({
        profiles: [],
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount || 0,
          totalFiltered: filteredCount || 0,
          totalPages: Math.ceil((filteredCount || 0) / limitNum),
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    // Transform database records to frontend format (no client-side filtering)
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const formattedProfiles: JobSeekerProfile[] = dbProfiles.map(
      (profile: DbJobseekerProfileListView) => {
        const lastActivity = profile.last_activity_at
          ? new Date(profile.last_activity_at)
          : new Date(profile.created_at);
        return {
          id: profile.id,
          userId: profile.user_id,
          name: formatName(profile),
          email: profile.email,
          phoneNumber: profile.mobile || null, // Use mobile from profile directly
          status: profile.verification_status || "pending",
          createdAt: profile.created_at,
          experience: profile.experience,
          location: extractLocation(profile),
          employeeId: profile.employee_id,
          sinNumber: profile.sin_number,
          sinExpiry: profile.sin_expiry,
          workPermitUci: profile.work_permit_uci,
          workPermitExpiry: profile.work_permit_expiry,
          billingEmail: profile.billing_email,
          lastActivityAt: profile.last_activity_at,
          isInactive: lastActivity < sixtyDaysAgo,
          paymentMethod: profile.payment_method,
          cashDeduction: profile.cash_deduction,
          sinPayrollHoursCap: profile.sin_payroll_hours_cap,
          hstGst: profile.hst_gst,
        };
      }
    );

    // Calculate pagination metadata
    const totalFiltered = filteredCount || 0;
    const totalPages = Math.ceil(totalFiltered / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    res.json({
      profiles: formattedProfiles,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount || 0,
        totalFiltered,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching jobseeker profiles:", error);
    res.status(500).json({
      error: "An unexpected error occurred while fetching jobseeker profiles",
    });
  }
};
