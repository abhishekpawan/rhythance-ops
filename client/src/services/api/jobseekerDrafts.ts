import axios from "axios";
import { api } from "./index";
import { ProfileData } from "./profile";

// The jobseeker drafts' types and calls (moved out of jobseeker.ts unchanged, R-9s; jobseeker.ts re-exports them).

// Add JobseekerProfileDraftResponse type
export interface JobseekerDraftResponse {
  draft: ProfileData;
  currentStep: number;
  lastUpdated: string | null;
  email?: string;
  title?: string;
  createdAt?: string;
  createdByUserId?: string;
  updatedAt?: string;
  updatedByUserId?: string;
}

interface JobseekerDraft {
  id: string;
  user_id: string;
  data: Record<string, unknown>;
  email: string;
  lastUpdated: string;
  createdAt: string;
  createdByUserId: string;
  updatedAt: string;
  updatedByUserId: string;
}

// Add pagination parameters interface for drafts
export interface DraftPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  emailFilter?: string;
  creatorFilter?: string;
  updaterFilter?: string;
  dateFilter?: string;
  createdDateFilter?: string;
}

// Add paginated response interface for drafts
export interface PaginatedDraftResponse {
  drafts: JobseekerDraft[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Add new functions for jobseeker profile drafts
export const getAllJobseekerDrafts = async (
  params: DraftPaginationParams = {}
): Promise<PaginatedDraftResponse> => {
  try {
    // Build query parameters
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());
    if (params.search) queryParams.append("search", params.search);
    if (params.emailFilter)
      queryParams.append("emailFilter", params.emailFilter);
    if (params.creatorFilter)
      queryParams.append("creatorFilter", params.creatorFilter);
    if (params.updaterFilter)
      queryParams.append("updaterFilter", params.updaterFilter);
    if (params.dateFilter) queryParams.append("dateFilter", params.dateFilter);
    if (params.createdDateFilter)
      queryParams.append("createdDateFilter", params.createdDateFilter);

    const response = await api.get(
      `/api/jobseekers/drafts?${queryParams.toString()}`
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch jobseeker drafts"
      );
    }
    throw error;
  }
};

export const getJobseekerDraft = async (
  id: string
): Promise<JobseekerDraftResponse> => {
  try {
    const response = await api.get(`/api/jobseekers/drafts/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch jobseeker draft"
      );
    }
    throw error;
  }
};

export const saveJobseekerDraft = async (
  draftData: Partial<ProfileData>
): Promise<{
  id: string;
  lastUpdated: string;
  email?: string;
  title?: string;
  createdAt?: string;
  createdByUserId?: string;
  updatedAt?: string;
  updatedByUserId?: string;
}> => {
  try {
    // Make sure email is included in the top level if it exists in the data
    const requestData = {
      ...draftData,
      email: draftData.email, // Ensure email is explicitly included
    };

    // For creating new drafts or updating drafts without an ID
    if (!draftData.id) {
      const response = await api.post("/api/jobseekers/drafts", requestData);
      return response.data.draft;
    }

    // For updating existing drafts
    const response = await api.put(
      `/api/jobseekers/drafts/${draftData.id}`,
      requestData
    );
    return response.data.draft;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to save jobseeker draft"
      );
    }
    throw error;
  }
};

export const deleteJobseekerDraft = async (
  id: string
): Promise<{ deletedId: string }> => {
  try {
    const response = await api.delete(`/api/jobseekers/drafts/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to delete jobseeker draft"
      );
    }
    throw error;
  }
};
