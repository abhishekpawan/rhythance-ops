import axios, { AxiosRequestConfig } from "axios";
import { api, clearCacheFor } from "./index";
import {
  JobSeekerProfile,
  JobSeekerDetailedProfile,
} from "../../types/jobseeker";

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  nameFilter?: string;
  emailFilter?: string;
  phoneFilter?: string;
  locationFilter?: string;
  experienceFilter?: string;
  statusFilter?: string;
  dateFilter?: string;
  employeeIdFilter?: string;
  sinNumberFilter?: string;
  sinExpiryFilter?: string;
  workPermitUciFilter?: string;
  workPermitExpiryFilter?: string;
  sinExpiryStatusFilter?: string;
  workPermitExpiryStatusFilter?: string;
}

export interface PaginatedJobSeekerResponse {
  profiles: JobSeekerProfile[];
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

export const getJobseekerProfiles = async (
  params: PaginationParams = {}
): Promise<PaginatedJobSeekerResponse> => {
  try {
    const config: AxiosRequestConfig = {
      method: "GET",
      url: "/api/jobseekers",
      params: {
        page: params.page || 1,
        limit: params.limit || 10,
        ...(params.search && { search: params.search }),
        ...(params.nameFilter && { nameFilter: params.nameFilter }),
        ...(params.emailFilter && { emailFilter: params.emailFilter }),
        ...(params.phoneFilter && { phoneFilter: params.phoneFilter }),
        ...(params.locationFilter && { locationFilter: params.locationFilter }),
        ...(params.employeeIdFilter && {
          employeeIdFilter: params.employeeIdFilter,
        }),
        ...(params.experienceFilter &&
          params.experienceFilter !== "all" && {
            experienceFilter: params.experienceFilter,
          }),
        ...(params.statusFilter &&
          params.statusFilter !== "all" && {
            statusFilter: params.statusFilter,
          }),
        ...(params.dateFilter && { dateFilter: params.dateFilter }),
        ...(params.sinNumberFilter && { sinNumberFilter: params.sinNumberFilter }),
        ...(params.sinExpiryFilter && { sinExpiryFilter: params.sinExpiryFilter }),
        ...(params.workPermitUciFilter && { workPermitUciFilter: params.workPermitUciFilter }),
        ...(params.workPermitExpiryFilter && { workPermitExpiryFilter: params.workPermitExpiryFilter }),
        ...(params.sinExpiryStatusFilter &&
          params.sinExpiryStatusFilter !== "all" && {
            sinExpiryStatusFilter: params.sinExpiryStatusFilter,
          }),
        ...(params.workPermitExpiryStatusFilter &&
          params.workPermitExpiryStatusFilter !== "all" && {
            workPermitExpiryStatusFilter: params.workPermitExpiryStatusFilter,
          }),
      },
    };

    const response = await api.get("/api/jobseekers", config);
    return response.data;
  } catch (error) {
    console.error("Error fetching jobseeker profiles:", error);
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch jobseeker profiles"
      );
    }
    throw error;
  }
};

export const getJobseekerProfile = async (
  id: string
): Promise<JobSeekerDetailedProfile> => {
  try {
    const response = await api.get(`/api/jobseekers/profile/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch jobseeker profile"
      );
    }
    throw error;
  }
};

export const updateJobseekerStatus = async (
  id: string,
  status: "pending" | "verified" | "rejected",
  rejectionReason: string | null = null
) => {
  try {
    const response = await api.put(`/api/jobseekers/profile/${id}/status`, {
      status,
      rejectionReason,
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to update jobseeker status"
      );
    }
    throw error;
  }
};

export const activateJobseeker = async (id: string) => {
  try {
    const response = await api.put(`/api/jobseekers/profile/${id}/activate`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to activate jobseeker"
      );
    }
    throw error;
  }
};

// Add delete jobseeker function
export const deleteJobseeker = async (
  id: string
): Promise<{ message: string; deletedId: string }> => {
  try {
    const response = await api.delete(`/api/jobseekers/profile/${id}`);
    // Clear cache for jobseeker list after deletion
    clearCacheFor("/api/jobseekers");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to delete jobseeker profile"
      );
    }
    throw error;
  }
};

export * from "./jobseekerDrafts";
