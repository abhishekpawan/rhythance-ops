import { Router, Request, Response } from "express";
import { authenticateToken, hasAccessRole } from "../middleware/auth.js";
import { isFeatureEnabled } from "../services/featureFlags.js";
import {
  PAY_TABLE_TIMESHEET_COLUMNS,
  parseLimit,
  parsePage,
  positionIdsOf,
  toPayTableRows,
  type PayTableTimesheet,
  type PositionTitles,
} from "../services/jobseekerPayTable.js";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const router = Router();

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// PostgREST answer for a page past the last row ("Requested range not satisfiable")
const RANGE_NOT_SATISFIABLE = "PGRST103";

/**
 * A jobseeker's own timesheets as a pay table (date, position, hours, gross pay).
 * GET /api/metrics/jobseekers/:candidateId/pay-table?page=1&limit=10
 *
 * Own data only: the role must be jobseeker and `candidateId` the caller's own
 * auth user id (staff are refused). Behind the `jobseeker_pay_table` flag.
 * Only the columns in PAY_TABLE_TIMESHEET_COLUMNS are read and the rows are built
 * field by field, so the agency's markup (bill rates, invoice amounts, client
 * names, hourly pay rates, deductions) can never reach the response.
 * @access Private (JobSeeker, own data only)
 */
router.get(
  "/:candidateId/pay-table",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { candidateId } = req.params;

      if (
        !hasAccessRole(req.user, "jobseeker") ||
        req.user?.id !== candidateId
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      if (!(await isFeatureEnabled("jobseeker_pay_table"))) {
        return res.status(404).json({ error: "Not available" });
      }

      const { data: profile, error: profileError } = await supabase
        .from("jobseeker_profiles")
        .select("id")
        .eq("user_id", candidateId)
        .maybeSingle();

      if (profileError) {
        console.error(
          "Error fetching jobseeker profile for pay table:",
          profileError
        );
        return res.status(500).json({
          error: "An unexpected error occurred while fetching the pay table",
        });
      }
      if (!profile) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      const page = parsePage(req.query.page);
      const limit = parseLimit(req.query.limit);
      const from = (page - 1) * limit;

      const { data, error, count } = await supabase
        .from("timesheets")
        .select(PAY_TABLE_TIMESHEET_COLUMNS, { count: "exact" })
        .eq("jobseeker_profile_id", profile.id)
        .order("week_end_date", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + limit - 1);

      if (error && error.code === RANGE_NOT_SATISFIABLE) {
        // A page past the last row: no rows, but the total is still told.
        const { count: total, error: countError } = await supabase
          .from("timesheets")
          .select("id", { count: "exact", head: true })
          .eq("jobseeker_profile_id", profile.id);
        if (countError) throw countError;
        return res.json({ rows: [], page, limit, total: total ?? 0 });
      }
      if (error) throw error;

      const timesheets = (data || []) as unknown as PayTableTimesheet[];

      // Position titles (and nothing else of the position) for this page's rows.
      const titles = new Map<string, string | null>();
      const positionIds = positionIdsOf(timesheets);
      if (positionIds.length > 0) {
        const { data: positions, error: positionsError } = await supabase
          .from("positions")
          .select("id, title")
          .in("id", positionIds);
        if (positionsError) throw positionsError;
        for (const position of positions || []) {
          titles.set(position.id, position.title);
        }
      }

      res.json({
        rows: toPayTableRows(timesheets, titles as PositionTitles),
        page,
        limit,
        total: count ?? 0,
      });
    } catch (error) {
      console.error("Unexpected error fetching jobseeker pay table:", error);
      res.status(500).json({
        error: "An unexpected error occurred while fetching the pay table",
      });
    }
  }
);

export default router;
