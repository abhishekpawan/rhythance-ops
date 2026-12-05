import axios from "axios";
import { api } from "./index";

// Jobseeker "Pay by job" table API (dashboard)

export interface PayTableRow {
  id: string;
  /** the week-ending date, YYYY-MM-DD (a calendar date, never parse it with `new Date`) */
  weekEndDate: string;
  positionTitle: string | null;
  hours: number;
  grossPay: number;
}

export interface JobseekerPayTableResponse {
  rows: PayTableRow[];
  page: number;
  limit: number;
  total: number;
}

export interface PayTableQueryParams {
  page?: number;
  limit?: number;
}

/** An answer the server refused; `status` tells the table whether it is "not available" (404) or a real failure. */
export class PayTableError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "PayTableError";
    this.status = status;
  }
}

/**
 * One page of the signed-in jobseeker's timesheets as pay rows, newest week first.
 * @param candidateId - the signed-in user id (same as the metric cards)
 * @param params - page (default 1) and limit (default 10)
 */
export const getJobseekerPayTable = async (
  candidateId: string,
  { page = 1, limit = 10 }: PayTableQueryParams = {}
): Promise<JobseekerPayTableResponse> => {
  try {
    const response = await api.get(
      `/api/metrics/jobseekers/${encodeURIComponent(candidateId)}/pay-table`,
      { params: { page, limit } }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new PayTableError(
        error.response.data?.error || "Failed to fetch pay table",
        error.response.status
      );
    }
    throw error;
  }
};
