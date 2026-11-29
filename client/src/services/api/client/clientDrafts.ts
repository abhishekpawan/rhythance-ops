import axios from "axios";
import { api, clearCacheFor } from "../index";
import type {
  ClientData,
  ClientDraftResponse,
  ClientDraftPaginationParams,
  PaginatedClientDraftResponse,
} from "./clientTypes";

export const saveClientDraft = async (
  draftData: Partial<ClientData>
): Promise<ClientDraftResponse> => {
  try {
    // For creating new drafts or updating drafts without an ID
    if (!draftData.id) {
      const response = await api.post("/api/clients/draft", draftData);
      return response.data;
    }

    // For updating existing drafts
    const response = await api.put(
      `/api/clients/draft/${draftData.id}`,
      draftData
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to save client draft"
      );
    }
    throw error;
  }
};

export const getClientDraftById = async (
  id: string
): Promise<ClientDraftResponse> => {
  try {
    const response = await api.get(`/api/clients/draft/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch client draft"
      );
    }
    throw error;
  }
};

export const getAllClientDrafts = async (
  params: ClientDraftPaginationParams = {}
): Promise<PaginatedClientDraftResponse> => {
  try {
    const queryParams = new URLSearchParams();

    // Add all parameters to query string
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());
    if (params.search) queryParams.append("search", params.search);
    if (params.companyNameFilter)
      queryParams.append("companyNameFilter", params.companyNameFilter);
    if (params.shortCodeFilter)
      queryParams.append("shortCodeFilter", params.shortCodeFilter);
    if (params.listNameFilter)
      queryParams.append("listNameFilter", params.listNameFilter);
    if (params.contactPersonFilter)
      queryParams.append("contactPersonFilter", params.contactPersonFilter);
    if (params.creatorFilter)
      queryParams.append("creatorFilter", params.creatorFilter);
    if (params.updaterFilter)
      queryParams.append("updaterFilter", params.updaterFilter);
    if (params.dateFilter) queryParams.append("dateFilter", params.dateFilter);
    if (params.createdDateFilter)
      queryParams.append("createdDateFilter", params.createdDateFilter);

    const response = await api.get(
      `/api/clients/drafts?${queryParams.toString()}`
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch client drafts"
      );
    }
    throw error;
  }
};

export const deleteClientDraft = async (
  id: string
): Promise<{ success: boolean; message: string; deletedId: string }> => {
  try {
    const response = await api.delete(`/api/clients/draft/${id}`);
    // Clear cache for drafts list after deletion
    clearCacheFor("/api/clients/drafts");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to delete client draft"
      );
    }
    throw error;
  }
};
