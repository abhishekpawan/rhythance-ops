import axios from "axios";
import { api, clearCacheFor } from "../index";
import type {
  AssignmentRecord,
  CandidateAssignmentFilters,
  CandidateAssignmentsResponse,
} from "./positionAssignmentTypes";
import type { PositionData } from "./positionTypes";

/**
 * Assign candidate to position
 */

// Helper function to transform position data from snake_case to camelCase
const transformPositionData = (data: Record<string, unknown>): PositionData => {
  if (!data) return data as PositionData;

  return {
    ...data,
    numberOfPositions: data.number_of_positions as number,
    assignedJobseekers: data.assigned_jobseekers as string[],
    // Keep both formats for compatibility
    number_of_positions: data.number_of_positions,
    assigned_jobseekers: data.assigned_jobseekers,
  } as PositionData;
};

export const assignCandidateToPosition = async (
  positionId: string,
  candidateId: string,
  startDate: string,
  endDate: string,
  sendEmail: boolean = true
): Promise<{
  success: boolean;
  message: string;
  /** the server's refusal code, e.g. ASSIGNMENT_OVERLAP */
  code?: string;
  assignedJobseekers: string[];
  position: PositionData;
  assignment?: Record<string, unknown>;
}> => {
  try {
    const response = await api.post(`/api/positions/${positionId}/assign`, {
      candidateId,
      startDate,
      endDate,
      sendEmail,
    });

    // Clear cache for position assignments after successful assignment
    if (response.data.success) {
      clearCacheFor(`/api/positions/${positionId}/assignments`);
      clearCacheFor("/api/positions");
      clearCacheFor(`/api/jobseekers/position-candidates/${positionId}`);
    }

    return {
      success: response.data.success,
      message: response.data.message,
      assignedJobseekers: response.data.assignedJobseekers,
      position: transformPositionData(response.data.position),
      assignment: response.data.assignment,
    };
  } catch (error: unknown) {
    const axiosError = error as {
      response?: { data?: { error?: string; code?: string } };
    };
    console.error("Error assigning candidate to position:", error);
    return {
      success: false,
      code: axiosError.response?.data?.code,
      message: axiosError.response?.data?.error || "Failed to assign candidate",
      assignedJobseekers: [],
      position: {} as PositionData,
    };
  }
};

/**
 * Remove candidate from position
 */
export const removeCandidateFromPosition = async (
  positionId: string,
  candidateId: string,
  sendEmail: boolean = true
): Promise<{
  success: boolean;
  message: string;
  assignedJobseekers: string[];
  position: PositionData;
}> => {
  try {
    const response = await api.delete(
      `/api/positions/${positionId}/assign/${candidateId}`,
      {
        params: { sendEmail },
        data: { sendEmail },
      }
    );

    // Clear cache for position assignments after successful removal
    if (response.data.success) {
      clearCacheFor(`/api/positions/${positionId}/assignments`);
      clearCacheFor("/api/positions");
      clearCacheFor(`/api/jobseekers/position-candidates/${positionId}`);
    }

    return {
      success: response.data.success,
      message: response.data.message,
      assignedJobseekers: response.data.assignedJobseekers,
      position: transformPositionData(response.data.position),
    };
  } catch (error: unknown) {
    const axiosError = error as { response?: { data?: { error?: string } } };
    console.error("Error removing candidate from position:", error);
    return {
      success: false,
      message: axiosError.response?.data?.error || "Failed to remove candidate",
      assignedJobseekers: [],
      position: {} as PositionData,
    };
  }
};

export const getPositionAssignments = async (
  positionId: string,
  params?: { activeOnly?: boolean; status?: string }
): Promise<{
  success: boolean;
  assignments: AssignmentRecord[];
}> => {
  try {
    const query = new URLSearchParams();
    if (params?.activeOnly !== undefined) {
      query.set("activeOnly", String(params.activeOnly));
    }
    if (params?.status) {
      query.set("status", params.status);
    }
    const queryString = query.toString() ? `?${query.toString()}` : "";
    const response = await api.get(
      `/api/positions/${positionId}/assignments${queryString}`
    );

    return {
      success: response.data.success,
      assignments: response.data.assignments || [],
    };
  } catch (error: unknown) {
    console.error("Error fetching position assignments:", error);
    return {
      success: false,
      assignments: [],
    };
  }
};

// Get candidate assignments for a specific candidate
export const getCandidateAssignments = async (
  candidateId: string,
  params: CandidateAssignmentFilters = {}
): Promise<CandidateAssignmentsResponse> => {
  try {
    const queryParams = new URLSearchParams();

    // Add pagination params
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());

    // Add filter params
    if (params.status) queryParams.append("status", params.status);
    if (params.startDate) queryParams.append("startDate", params.startDate);
    if (params.endDate) queryParams.append("endDate", params.endDate);
    if (params.search) queryParams.append("search", params.search);
    if (params.employmentType)
      queryParams.append("employmentType", params.employmentType);
    if (params.positionCategory)
      queryParams.append("positionCategory", params.positionCategory);

    const response = await api.get(
      `/api/positions/candidate/${candidateId}/assignments?${queryParams.toString()}`
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch candidate assignments"
      );
    }
    throw error;
  }
};
