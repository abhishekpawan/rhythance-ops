import axios from "axios";
import { api, clearCacheFor } from "../index";
import type {
  PaginatedPositionDraftResponse,
  PositionDraftFilters,
  PositionDraftResponse,
} from "./positionDraftTypes";
import type { PositionDraftData } from "./positionTypes";

// Position drafts management
export const savePositionDraft = async (
  draftData: PositionDraftData
): Promise<PositionDraftResponse> => {
  try {
    // For creating new drafts or updating drafts without an ID
    if (!draftData.id) {
      const response = await api.post("/api/positions/draft", draftData);
      return response.data;
    }

    // For updating existing drafts
    const response = await api.put(
      `/api/positions/draft/${draftData.id}`,
      draftData
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to save position draft"
      );
    }
    throw error;
  }
};

export const getPositionDraftById = async (
  id: string
): Promise<PositionDraftResponse> => {
  try {
    const response = await api.get(`/api/positions/draft/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch position draft"
      );
    }
    throw error;
  }
};

export const getAllPositionDrafts = async (
  filters?: PositionDraftFilters
): Promise<PaginatedPositionDraftResponse> => {
  try {
    const queryParams = new URLSearchParams();

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          queryParams.append(key, value.toString());
        }
      });
    }

    const queryString = queryParams.toString();
    const url = queryString
      ? `/api/positions/draft?${queryString}`
      : `/api/positions/draft`;

    const response = await api.get(url);
    return response.data;
  } catch (error) {
    console.error("Error fetching position drafts:", error);
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch position drafts"
      );
    }
    throw error;
  }
};

export const deletePositionDraft = async (
  id: string
): Promise<{ success: boolean; message: string; deletedId: string }> => {
  try {
    const response = await api.delete(`/api/positions/draft/${id}`);
    // Clear cache for drafts list after deletion
    clearCacheFor("/api/positions/draft");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to delete position draft"
      );
    }
    throw error;
  }
};
