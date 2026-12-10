import axios, { AxiosRequestConfig } from "axios";
import { api, clearCacheFor } from "../index";
import type {
  PaginatedPositionResponse,
  PositionData,
  PositionPaginationParams,
  PositionResponse,
} from "./positionTypes";

// Generate position code for a client
export const generatePositionCode = async (
  clientId: string
): Promise<{ positionCode: string; clientShortCode: string }> => {
  try {
    const response = await api.get(`/api/positions/generate-code/${clientId}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to generate position code"
      );
    }
    throw error;
  }
};

export const getPosition = async (id: string): Promise<PositionData> => {
  try {
    const response = await api.get(`/api/positions/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to fetch position");
    }
    throw error;
  }
};

export const getPositions = async (
  params: PositionPaginationParams = {}
): Promise<PaginatedPositionResponse> => {
  try {
    const config: AxiosRequestConfig = {
      method: "GET",
      url: "/api/positions",
      params: {
        page: params.page || 1,
        limit: params.limit || 10,
        ...(params.search && { search: params.search }),
        ...(params.positionIdFilter && {
          positionIdFilter: params.positionIdFilter,
        }),
        ...(params.positionNumberFilter && {
          positionNumberFilter: params.positionNumberFilter,
        }),
        ...(params.titleFilter && { titleFilter: params.titleFilter }),
        ...(params.clientFilter && { clientFilter: params.clientFilter }),
        ...(params.locationFilter && { locationFilter: params.locationFilter }),
        ...(params.employmentTermFilter &&
          params.employmentTermFilter !== "all" && {
            employmentTermFilter: params.employmentTermFilter,
          }),
        ...(params.employmentTypeFilter &&
          params.employmentTypeFilter !== "all" && {
            employmentTypeFilter: params.employmentTypeFilter,
          }),
        ...(params.positionCategoryFilter &&
          params.positionCategoryFilter !== "all" && {
            positionCategoryFilter: params.positionCategoryFilter,
          }),
        ...(params.experienceFilter &&
          params.experienceFilter !== "all" && {
            experienceFilter: params.experienceFilter,
          }),
        ...(params.showOnPortalFilter &&
          params.showOnPortalFilter !== "all" && {
            showOnPortalFilter: params.showOnPortalFilter,
          }),
        ...(params.dateFilter && { dateFilter: params.dateFilter }),
        ...(params.isSubcategoryFilter &&
          params.isSubcategoryFilter !== "all" && {
            isSubcategoryFilter: params.isSubcategoryFilter,
          }),
      },
    };

    const response = await api.get("/api/positions", config);
    return response.data;
  } catch (error) {
    console.error("Error fetching positions:", error);
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to fetch positions");
    }
    throw error;
  }
};

export const createPosition = async (
  positionData: PositionData
): Promise<PositionResponse> => {
  try {
    const response = await api.post("/api/positions", positionData);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to create position");
    }
    throw error;
  }
};

export const updatePosition = async (
  id: string,
  positionData: PositionData
): Promise<PositionResponse> => {
  try {
    console.log(`Making PUT request to /api/positions/${id}`);
    const response = await api.put(`/api/positions/${id}`, positionData);

    // Clear cache for this position and the positions list
    clearCacheFor(`/api/positions/${id}`);
    clearCacheFor("/api/positions");
    return response.data;
  } catch (error) {
    console.error("Error updating position:", error);
    if (axios.isAxiosError(error) && error.response) {
      console.error("Server error details:", error.response.data);
      throw new Error(error.response.data.error || "Failed to update position");
    }
    throw error;
  }
};

export const deletePosition = async (
  id: string
): Promise<{ success: boolean; message: string; deletedId: string }> => {
  try {
    const response = await api.delete(`/api/positions/${id}`);
    // Clear cache for positions list after deletion
    clearCacheFor("/api/positions");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to delete position");
    }
    throw error;
  }
};
